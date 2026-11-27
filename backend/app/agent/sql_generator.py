import json
import logging
from typing import List, Optional
from google import genai
from google.genai import errors as genai_errors
from google.genai import types

from app.config import get_settings
from app.schemas.agent import GeneratedSQLOutput
from app.schemas.dataset import ColumnSchemaInfo

logger = logging.getLogger(__name__)


def _has_valid_gemini_key() -> bool:
    key = get_settings().gemini_api_key.strip()
    return bool(key and key != "your_api_key_here")


def _fallback_sql_from_schema(question: str, table_name: str, columns: List[ColumnSchemaInfo]) -> GeneratedSQLOutput:
    q_lower = question.lower()
    col_names = {c.name.lower(): c.name for c in columns}

    num_col = next(
        (col_names[k] for k in ("revenue", "total_amount", "amount", "sales", "price", "quantity") if k in col_names),
        None,
    )
    if not num_col:
        for c in columns:
            if c.sql_type in ("INTEGER", "FLOAT", "NUMERIC"):
                num_col = c.name
                break

    cat_col = next(
        (col_names[k] for k in ("category", "product_name", "region", "customer_id") if k in col_names),
        None,
    )
    date_col = next(
        (col_names[k] for k in ("order_date", "date", "created_at") if k in col_names),
        None,
    )

    if ("trend" in q_lower or "month" in q_lower) and date_col and num_col:
        sql = (
            f'SELECT substr("{date_col}", 1, 7) AS period, '
            f'ROUND(SUM("{num_col}"), 2) AS total_value '
            f'FROM "{table_name}" GROUP BY period ORDER BY period ASC LIMIT 100'
        )
        return GeneratedSQLOutput(
            sql=sql,
            explanation=f"Aggregated {num_col} by month from {date_col}.",
            suggested_chart="line",
            x_column="period",
            y_column="total_value",
        )

    if cat_col and num_col and ("each" in q_lower or "by " in q_lower or "top" in q_lower or "which" in q_lower):
        order_dir = "ASC" if ("drop" in q_lower or "lowest" in q_lower or "least" in q_lower) else "DESC"
        limit_n = 5 if "top" in q_lower else 50
        sql = (
            f'SELECT "{cat_col}", ROUND(SUM("{num_col}"), 2) AS total_{num_col} '
            f'FROM "{table_name}" GROUP BY "{cat_col}" ORDER BY total_{num_col} {order_dir} LIMIT {limit_n}'
        )
        return GeneratedSQLOutput(
            sql=sql,
            explanation=f"Grouped {num_col} by {cat_col}.",
            suggested_chart="bar",
            x_column=cat_col,
            y_column=f"total_{num_col}",
        )

    if num_col and ("average" in q_lower or "avg" in q_lower):
        sql = f'SELECT ROUND(AVG("{num_col}"), 2) AS avg_{num_col} FROM "{table_name}" LIMIT 1'
        return GeneratedSQLOutput(
            sql=sql,
            explanation=f"Calculated average of {num_col}.",
            suggested_chart="none",
        )

    sql = f'SELECT * FROM "{table_name}" LIMIT 25'
    return GeneratedSQLOutput(
        sql=sql,
        explanation="Returned preview rows from the selected dataset.",
        suggested_chart="none",
    )


def generate_sql_query(
    question: str,
    table_name: str,
    columns: List[ColumnSchemaInfo],
    schema_prompt: str,
    prior_error_context: Optional[str] = None,
) -> GeneratedSQLOutput:
    settings = get_settings()
    if not _has_valid_gemini_key():
        return _fallback_sql_from_schema(question, table_name, columns)

    client = genai.Client(api_key=settings.gemini_api_key)

    system_instruction = (
        "You are QueryPilot's Text-to-SQL analyst for SQLite. "
        "Generate ONLY a single read-only SELECT query using exact column and table names from the schema. "
        "Never use INSERT, UPDATE, DELETE, DROP, ALTER, CREATE, ATTACH, PRAGMA, or multiple statements. "
        "Always include a reasonable LIMIT (such as LIMIT 100) unless returning a single aggregate row. "
        "Choose a chart type ('bar', 'line', 'pie', 'scatter', 'area', or 'none') when helpful."
    )

    user_content = (
        f"Schema:\n{schema_prompt}\n\n"
        f"User Question: {question}\n"
    )
    if prior_error_context:
        user_content += f"\nPrevious SQL Attempt Failed:\n{prior_error_context}\nGenerate a corrected SELECT query.\n"

    try:
        response = client.models.generate_content(
            model=settings.gemini_model,
            contents=user_content,
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                temperature=0.1,
                response_mime_type="application/json",
                response_schema=GeneratedSQLOutput,
            ),
        )

        if response.parsed and isinstance(response.parsed, GeneratedSQLOutput):
            return response.parsed

        if response.text:
            data = json.loads(response.text)
            return GeneratedSQLOutput(**data)
    except (genai_errors.APIError, Exception) as exc:
        logger.warning("Gemini SQL generation unavailable (%s); falling back to schema heuristic.", exc)

    return _fallback_sql_from_schema(question, table_name, columns)