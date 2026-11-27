from datetime import datetime, timezone
import json
import time
from typing import Any, Callable, Dict, List, Optional
from sqlalchemy.orm import Session

from app.agent.schema_inspector import inspect_dataset_schema
from app.agent.self_corrector import generate_corrected_sql
from app.agent.sql_executor import SQLExecutionError, execute_safe_sql
from app.agent.sql_generator import generate_sql_query
from app.agent.sql_validator import validate_sql_query
from app.config import get_settings
from app.database.models import QueryLogRecord
from app.schemas.agent import (
    AgentActivityStep,
    ChatQueryResponse,
    GeneratedSQLOutput,
)


def _now_utc() -> datetime:
    return datetime.now(timezone.utc)


def _make_step(
    step_number: int,
    action: str,
    description: str,
    status: str,
    duration_ms: Optional[float] = None,
) -> AgentActivityStep:
    return AgentActivityStep(
        step_number=step_number,
        action=action,
        description=description,
        status=status,  # type: ignore[arg-type]
        timestamp=_now_utc(),
        duration_ms=duration_ms,
    )


def run_analyst_agent(
    db: Session,
    dataset_id: int,
    question: str,
    analyze_fn: Optional[Callable[[List[str], List[Dict[str, Any]], str], Dict[str, Any]]] = None,
    chart_fn: Optional[
        Callable[[List[str], List[Dict[str, Any]], GeneratedSQLOutput, str], Optional[Dict[str, Any]]]
    ] = None,
) -> ChatQueryResponse:
    settings = get_settings()
    max_attempts = max(1, settings.max_sql_attempts)
    total_start = time.perf_counter()
    steps: List[AgentActivityStep] = []
    step_counter = 1

    def record_step(action: str, description: str, status: str, start_ts: Optional[float] = None) -> None:
        nonlocal step_counter
        elapsed = round((time.perf_counter() - start_ts) * 1000.0, 2) if start_ts is not None else None
        steps.append(_make_step(step_counter, action, description, status, elapsed))
        step_counter += 1

    # Step 1: Understand question
    t0 = time.perf_counter()
    record_step(
        "Understanding question",
        "Parsed natural-language analytical request.",
        "success",
        t0,
    )

    # Step 2 & 3: Inspect schema & identify relevant columns
    t1 = time.perf_counter()
    try:
        dataset, columns, schema_prompt = inspect_dataset_schema(db=db, dataset_id=dataset_id)
    except ValueError as exc:
        record_step("Inspecting database schema", str(exc), "failed", t1)
        total_ms = round((time.perf_counter() - total_start) * 1000.0, 2)
        return ChatQueryResponse(
            dataset_id=dataset_id,
            question=question,
            status="failed",
            answer=str(exc),
            attempts=0,
            retry_count=0,
            error_message=str(exc),
            total_response_ms=total_ms,
            activity_steps=steps,
        )

    record_step(
        "Inspecting database schema",
        f"Inspected table '{dataset.table_name}' with {len(columns)} columns.",
        "success",
        t1,
    )
    record_step(
        "Selecting relevant columns",
        f"Mapped candidate columns across {len(columns)} available fields.",
        "success",
    )

    initial_sql: Optional[str] = None
    final_sql: Optional[str] = None
    last_error: Optional[str] = None
    attempt_history: List[str] = []
    executed_columns: List[str] = []
    executed_rows: List[Dict[str, Any]] = []
    sql_exec_ms = 0.0
    succeeded = False
    attempts_used = 0
    latest_gen: Optional[GeneratedSQLOutput] = None

    for attempt in range(1, max_attempts + 1):
        attempts_used = attempt
        gen_start = time.perf_counter()

        if attempt == 1:
            generated = generate_sql_query(
                question=question,
                table_name=dataset.table_name,
                columns=columns,
                schema_prompt=schema_prompt,
            )
            initial_sql = generated.sql
            record_step(
                "Generating SQL",
                "Generated initial read-only SQL query.",
                "success",
                gen_start,
            )
        else:
            record_step(
                "Correcting SQL",
                f"Requesting SQL correction after attempt {attempt - 1} error.",
                "running",
            )
            generated = generate_corrected_sql(
                question=question,
                table_name=dataset.table_name,
                columns=columns,
                schema_prompt=schema_prompt,
                attempt_number=attempt - 1,
                failed_sql=final_sql or initial_sql or "",
                error_message=last_error or "Unknown SQL error",
                history=attempt_history,
            )
            record_step(
                "Generating corrected SQL",
                f"Prepared self-corrected SQL query (attempt {attempt}/{max_attempts}).",
                "success",
                gen_start,
            )

        latest_gen = generated
        val_start = time.perf_counter()
        validation = validate_sql_query(
            sql=generated.sql,
            allowed_table=dataset.table_name,
            max_rows=settings.max_result_rows,
        )
        if not validation.is_valid or not validation.normalized_sql:
            last_error = validation.error or "SQL validation failed."
            final_sql = generated.sql
            record_step("Validating query", last_error, "failed", val_start)
            attempt_history.append(f"Attempt {attempt} validation error: {last_error}")
            continue

        record_step("Validating query", "Passed AST safety and read-only checks.", "success", val_start)
        final_sql = validation.normalized_sql

        exec_start = time.perf_counter()
        try:
            cols, rows, elapsed_sql = execute_safe_sql(
                sql=final_sql,
                timeout_seconds=settings.sql_query_timeout_seconds,
                max_rows=settings.max_result_rows,
            )
            sql_exec_ms += elapsed_sql
            executed_columns = cols
            executed_rows = rows
            record_step(
                "Executing SQL" if attempt == 1 else "Executing corrected query",
                f"Returned {len(rows)} row(s) in {elapsed_sql:.1f} ms.",
                "success",
                exec_start,
            )
            succeeded = True
            break
        except SQLExecutionError as exc:
            last_error = str(exc)
            record_step("SQL error detected", last_error, "failed", exec_start)
            attempt_history.append(f"Attempt {attempt} execution error ({final_sql}): {last_error}")

    retry_count = max(0, attempts_used - 1) if succeeded else max(0, attempts_used - 1)

    analysis_summary = ""
    chart_payload: Optional[Dict[str, Any]] = None

    if succeeded:
        if analyze_fn is not None:
            a_start = time.perf_counter()
            analysis = analyze_fn(executed_columns, executed_rows, question)
            analysis_summary = str(analysis.get("summary", ""))
            record_step("Analyzing results", "Computed statistics and key findings.", "success", a_start)
        else:
            record_step("Analyzing results", f"Processed {len(executed_rows)} result rows.", "success")

        if chart_fn is not None and latest_gen is not None:
            c_start = time.perf_counter()
            chart_payload = chart_fn(executed_columns, executed_rows, latest_gen, question)
            record_step(
                "Generating chart",
                "Prepared chart specification." if chart_payload else "No chart needed for this result.",
                "success",
                c_start,
            )

        answer_text = (
            analysis_summary
            if analysis_summary
            else f"Query succeeded and returned {len(executed_rows)} row(s)."
        )
        record_step("Preparing final answer", "Completed analysis response.", "success")
    else:
        answer_text = (
            f"Unable to complete query after {attempts_used} attempt(s). "
            f"Last error: {last_error or 'Unknown error'}"
        )
        record_step("Preparing final answer", "Returned error summary after retries.", "failed")

    total_ms = round((time.perf_counter() - total_start) * 1000.0, 2)
    final_status = "success" if succeeded else "failed"

    log_record = QueryLogRecord(
        dataset_id=dataset.id,
        question=question,
        initial_sql=initial_sql,
        final_sql=final_sql,
        status=final_status,
        attempts=attempts_used,
        retry_count=retry_count,
        error_message=None if succeeded else last_error,
        answer_summary=answer_text,
        row_returned_count=len(executed_rows),
        sql_execution_ms=round(sql_exec_ms, 2),
        total_response_ms=total_ms,
        step_count=len(steps),
        activity_json=json.dumps([s.model_dump(mode="json") for s in steps]),
        chart_json=json.dumps(chart_payload) if chart_payload else None,
    )
    db.add(log_record)
    db.commit()
    db.refresh(log_record)

    return ChatQueryResponse(
        query_id=log_record.id,
        dataset_id=dataset.id,
        question=question,
        status=final_status,  # type: ignore[arg-type]
        answer=answer_text,
        initial_sql=initial_sql,
        final_sql=final_sql,
        attempts=attempts_used,
        retry_count=retry_count,
        error_message=None if succeeded else last_error,
        columns=executed_columns,
        rows=executed_rows,
        row_count=len(executed_rows),
        sql_execution_ms=round(sql_exec_ms, 2),
        total_response_ms=total_ms,
        activity_steps=steps,
        chart=chart_payload,
    )