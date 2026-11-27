import io
import json
from typing import Any, Dict, List, Tuple
import numpy as np
import pandas as pd
from sqlalchemy import Float, Integer, String, Text, text
from sqlalchemy.engine import Engine

from app.schemas.dataset import ColumnSchemaInfo
from app.utils.identifiers import deduplicate_identifiers, sanitize_identifier


def _map_series_to_sql_and_label(series: pd.Series) -> Tuple[str, Any, str]:
    non_null = series.dropna()
    if non_null.empty:
        return "TEXT", Text(), "TEXT"

    if pd.api.types.is_bool_dtype(series):
        return "INTEGER", Integer(), "BOOLEAN"

    if pd.api.types.is_integer_dtype(series):
        return "INTEGER", Integer(), "INTEGER"

    if pd.api.types.is_float_dtype(series):
        # Check if all non-null values are whole numbers
        if np.all(np.isfinite(non_null)) and np.all(np.equal(np.mod(non_null, 1), 0)):
            return "INTEGER", Integer(), "INTEGER"
        return "REAL", Float(), "FLOAT"

    # Try parsing strings as numeric or date/datetime when appropriate
    if pd.api.types.is_object_dtype(series) or pd.api.types.is_string_dtype(series):
        as_str = non_null.astype(str).str.strip()
        if len(as_str) > 0:
            numeric_parsed = pd.to_numeric(as_str.str.replace(",", "", regex=False), errors="coerce")
            if numeric_parsed.notna().mean() >= 0.95:
                return "REAL", Float(), "NUMERIC"

    return "TEXT", String(255), "TEXT"


def _clean_value_for_json(val: Any) -> Any:
    if val is None:
        return None
    if isinstance(val, (float, np.floating)):
        if not np.isfinite(val):
            return None
        return float(val)
    if isinstance(val, (int, np.integer)):
        return int(val)
    if isinstance(val, (bool, np.bool_)):
        return bool(val)
    if pd.isna(val):
        return None
    return str(val)


def parse_and_load_csv(
    csv_bytes: bytes,
    table_name: str,
    engine: Engine,
    preview_limit: int = 15,
) -> Tuple[str, int, int, List[ColumnSchemaInfo], List[Dict[str, Any]]]:
    if not csv_bytes or not csv_bytes.strip():
        raise ValueError("Uploaded CSV file is empty.")

    safe_table = sanitize_identifier(table_name, fallback="uploaded_dataset")

    try:
        df = pd.read_csv(io.BytesIO(csv_bytes), skip_blank_lines=True)
    except Exception as exc:
        raise ValueError(f"Failed to parse CSV file: {exc}") from exc

    if df.empty or len(df.columns) == 0:
        raise ValueError("CSV file contains no rows or no columns.")

    original_columns: List[str] = [str(col) for col in df.columns]
    sanitized_columns = deduplicate_identifiers(original_columns, prefix="column")
    df.columns = sanitized_columns

    # Normalize whitespace-only strings to NaN, then replace NaN/Inf with None for SQLite
    df = df.replace(r"^\s*$", np.nan, regex=True)

    column_infos: List[ColumnSchemaInfo] = []
    sqlalchemy_dtype_map: Dict[str, Any] = {}

    for orig_col, clean_col in zip(original_columns, sanitized_columns):
        series = df[clean_col]
        null_count = int(series.isna().sum())
        dtype_label, sa_type, sql_type_str = _map_series_to_sql_and_label(series)

        if sql_type_str == "INTEGER":
            df[clean_col] = pd.to_numeric(series, errors="coerce").astype("Int64")
        elif sql_type_str == "FLOAT" or sql_type_str == "NUMERIC":
            cleaned_num = (
                series.astype(str).str.replace(",", "", regex=False)
                if series.dtype == object or pd.api.types.is_string_dtype(series)
                else series
            )
            df[clean_col] = pd.to_numeric(cleaned_num, errors="coerce")
        else:
            df[clean_col] = series.where(series.notna(), None)

        samples = [
            _clean_value_for_json(v)
            for v in df[clean_col].dropna().unique()[:5]
        ]

        column_infos.append(
            ColumnSchemaInfo(
                name=clean_col,
                original_name=orig_col,
                dtype=dtype_label,
                sql_type=sql_type_str,
                nullable=null_count > 0,
                null_count=null_count,
                sample_values=samples,
            )
        )
        sqlalchemy_dtype_map[clean_col] = sa_type

    # Convert pandas nullable types to plain Python objects / None for SQLite insertion
    records_to_insert: List[Dict[str, Any]] = []
    for row in df.to_dict(orient="records"):
        cleaned_row = {k: _clean_value_for_json(v) for k, v in row.items()}
        records_to_insert.append(cleaned_row)

    with engine.begin() as conn:
        conn.execute(text(f'DROP TABLE IF EXISTS "{safe_table}"'))
        df_clean = pd.DataFrame(records_to_insert)
        df_clean.to_sql(
            name=safe_table,
            con=conn,
            if_exists="replace",
            index=False,
            dtype=sqlalchemy_dtype_map,
        )

    preview_rows = records_to_insert[:preview_limit]
    return (
        safe_table,
        len(records_to_insert),
        len(sanitized_columns),
        column_infos,
        preview_rows,
    )


def serialize_columns_json(columns: List[ColumnSchemaInfo]) -> str:
    return json.dumps([col.model_dump() for col in columns])


def deserialize_columns_json(raw_json: str) -> List[ColumnSchemaInfo]:
    try:
        items = json.loads(raw_json)
        return [ColumnSchemaInfo(**item) for item in items]
    except Exception:
        return []