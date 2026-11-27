import threading
import time
from typing import Any, Dict, List, Tuple
import numpy as np
import pandas as pd
from sqlalchemy import text

from app.config import get_settings
from app.database.connection import get_read_only_connection


class SQLExecutionError(Exception):
    pass


def _serialize_cell(value: Any) -> Any:
    if value is None:
        return None
    if isinstance(value, (float, np.floating)):
        return None if not np.isfinite(value) else float(value)
    if isinstance(value, (int, np.integer)):
        return int(value)
    if isinstance(value, (bool, np.bool_)):
        return bool(value)
    if pd.isna(value):
        return None
    return value


def execute_safe_sql(
    sql: str,
    timeout_seconds: int | None = None,
    max_rows: int | None = None,
) -> Tuple[List[str], List[Dict[str, Any]], float]:
    settings = get_settings()
    effective_timeout = timeout_seconds if timeout_seconds is not None else settings.sql_query_timeout_seconds
    effective_max_rows = max_rows if max_rows is not None else settings.max_result_rows

    start_perf = time.perf_counter()
    result_holder: Dict[str, Any] = {}
    error_holder: Dict[str, BaseException] = {}

    def _run_in_thread() -> None:
        try:
            with get_read_only_connection() as conn:
                cursor_result = conn.execute(text(sql))
                columns = list(cursor_result.keys())
                raw_rows = cursor_result.fetchmany(effective_max_rows)
                formatted_rows: List[Dict[str, Any]] = []
                for row in raw_rows:
                    mapping = row._mapping if hasattr(row, "_mapping") else dict(zip(columns, row))
                    formatted_rows.append({col: _serialize_cell(mapping[col]) for col in columns})
                result_holder["columns"] = columns
                result_holder["rows"] = formatted_rows
        except BaseException as exc:
            error_holder["exc"] = exc

    worker = threading.Thread(target=_run_in_thread, daemon=True)
    worker.start()
    worker.join(timeout=float(effective_timeout))

    elapsed_ms = round((time.perf_counter() - start_perf) * 1000.0, 2)

    if worker.is_alive():
        raise SQLExecutionError(f"SQL query exceeded timeout of {effective_timeout} seconds.")

    if "exc" in error_holder:
        raise SQLExecutionError(str(error_holder["exc"])) from error_holder["exc"]

    return result_holder["columns"], result_holder["rows"], elapsed_ms