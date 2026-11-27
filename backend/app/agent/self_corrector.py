from typing import List, Optional
from app.agent.sql_generator import generate_sql_query
from app.schemas.agent import GeneratedSQLOutput
from app.schemas.dataset import ColumnSchemaInfo


def build_error_context(
    attempt_number: int,
    failed_sql: str,
    error_message: str,
    history: List[str],
) -> str:
    history_block = "\n".join(history[-4:])
    return (
        f"Attempt {attempt_number} failed.\n"
        f"Failed SQL:\n{failed_sql}\n"
        f"Error Message:\n{error_message}\n"
        f"Recent Attempt History:\n{history_block}"
    )


def generate_corrected_sql(
    question: str,
    table_name: str,
    columns: List[ColumnSchemaInfo],
    schema_prompt: str,
    attempt_number: int,
    failed_sql: str,
    error_message: str,
    history: Optional[List[str]] = None,
) -> GeneratedSQLOutput:
    error_ctx = build_error_context(
        attempt_number=attempt_number,
        failed_sql=failed_sql,
        error_message=error_message,
        history=history or [],
    )
    return generate_sql_query(
        question=question,
        table_name=table_name,
        columns=columns,
        schema_prompt=schema_prompt,
        prior_error_context=error_ctx,
    )