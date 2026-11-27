import json
import re
import time
from pathlib import Path
from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Session

from app.agent.orchestrator import run_analyst_agent
from app.agent.sql_executor import SQLExecutionError, execute_safe_sql
from app.database.models import BenchmarkRunRecord, DatasetRecord
from app.database.seed import seed_sample_sales_dataset
from app.evaluation.metrics import compare_result_sets
from app.tools.chart_tool import build_chart_spec
from app.tools.python_analysis_tool import analyze_query_results
from app.utils.identifiers import sanitize_identifier

BENCHMARK_QUESTIONS_PATH = Path(__file__).resolve().parent / "benchmark_questions.json"


def load_benchmark_questions() -> List[Dict[str, Any]]:
    if not BENCHMARK_QUESTIONS_PATH.exists():
        raise FileNotFoundError(f"Benchmark questions not found at {BENCHMARK_QUESTIONS_PATH}")
    return json.loads(BENCHMARK_QUESTIONS_PATH.read_text(encoding="utf-8"))


def _adapt_sql_to_table(sql: str, target_table: str) -> str:
    safe_target = sanitize_identifier(target_table, fallback="sales_data")
    if safe_target == "sales_data":
        return sql
    return re.sub(r"\bsales_data\b", f'"{safe_target}"', sql)


def run_benchmark_suite(
    db: Session,
    dataset_id: Optional[int] = None,
    limit: Optional[int] = None,
    delay_seconds: float = 0.0,
) -> Dict[str, Any]:
    if dataset_id is not None:
        dataset = db.query(DatasetRecord).filter(DatasetRecord.id == dataset_id).first()
        if not dataset:
            raise ValueError(f"Dataset {dataset_id} not found.")
    else:
        dataset = db.query(DatasetRecord).filter(DatasetRecord.table_name == "sales_data").first()
        if not dataset:
            dataset = seed_sample_sales_dataset(db=db)

    questions = load_benchmark_questions()
    if limit is not None and limit > 0:
        questions = questions[:limit]

    total_q = len(questions)
    sql_success_count = 0
    correct_count = 0
    retry_triggered_count = 0
    retry_recovered_count = 0
    total_steps = 0
    total_sql_ms = 0.0
    total_resp_ms = 0.0
    details: List[Dict[str, Any]] = []

    for idx, item in enumerate(questions):
        q_text = str(item["question"])
        expected_sql = _adapt_sql_to_table(str(item["expected_sql"]), dataset.table_name)

        # Compute ground-truth rows against the selected dataset table
        expected_rows: List[Dict[str, Any]] = []
        try:
            _, exp_rows, _ = execute_safe_sql(expected_sql)
            expected_rows = exp_rows
        except SQLExecutionError:
            expected_rows = []

        agent_resp = run_analyst_agent(
            db=db,
            dataset_id=dataset.id,
            question=q_text,
            analyze_fn=analyze_query_results,
            chart_fn=build_chart_spec,
        )

        sql_ok = agent_resp.status == "success"
        if sql_ok:
            sql_success_count += 1

        if agent_resp.retry_count > 0:
            retry_triggered_count += 1
            if sql_ok:
                retry_recovered_count += 1

        is_correct = sql_ok and compare_result_sets(agent_resp.rows, expected_rows)
        if is_correct:
            correct_count += 1

        step_cnt = len(agent_resp.activity_steps)
        total_steps += step_cnt
        total_sql_ms += agent_resp.sql_execution_ms
        total_resp_ms += agent_resp.total_response_ms

        details.append(
            {
                "id": item.get("id"),
                "question": q_text,
                "category": item.get("category", "general"),
                "difficulty": item.get("difficulty", "medium"),
                "evaluation_method": item.get("evaluation_method", "result_comparison"),
                "sql_executed": sql_ok,
                "answer_correct": is_correct,
                "recovered_after_retry": sql_ok and agent_resp.retry_count > 0,
                "attempts": agent_resp.attempts,
                "retry_count": agent_resp.retry_count,
                "step_count": step_cnt,
                "sql_execution_ms": agent_resp.sql_execution_ms,
                "total_response_ms": agent_resp.total_response_ms,
                "generated_sql": agent_resp.final_sql,
                "error_message": agent_resp.error_message,
            }
        )

        if delay_seconds > 0 and idx < total_q - 1:
            time.sleep(delay_seconds)

    sql_success_rate = round((sql_success_count / total_q) * 100.0, 2) if total_q else 0.0
    answer_correctness_rate = round((correct_count / total_q) * 100.0, 2) if total_q else 0.0
    retry_recovery_rate = (
        round((retry_recovered_count / retry_triggered_count) * 100.0, 2)
        if retry_triggered_count > 0
        else 100.0
    )
    avg_steps = round(total_steps / total_q, 2) if total_q else 0.0
    avg_sql_ms = round(total_sql_ms / total_q, 2) if total_q else 0.0
    avg_resp_ms = round(total_resp_ms / total_q, 2) if total_q else 0.0

    record = BenchmarkRunRecord(
        dataset_id=dataset.id,
        total_questions=total_q,
        sql_success_rate=sql_success_rate,
        answer_correctness_rate=answer_correctness_rate,
        retry_recovery_rate=retry_recovery_rate,
        avg_agent_steps=avg_steps,
        avg_sql_execution_ms=avg_sql_ms,
        avg_response_ms=avg_resp_ms,
        is_complete=True,
        details_json=json.dumps(details),
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    return {
        "id": record.id,
        "dataset_id": record.dataset_id,
        "total_questions": record.total_questions,
        "sql_success_rate": record.sql_success_rate,
        "answer_correctness_rate": record.answer_correctness_rate,
        "retry_recovery_rate": record.retry_recovery_rate,
        "avg_agent_steps": record.avg_agent_steps,
        "avg_sql_execution_ms": record.avg_sql_execution_ms,
        "avg_response_ms": record.avg_response_ms,
        "created_at": record.created_at,
        "details": details,
    }


def list_benchmark_results(db: Session, limit: int = 20) -> List[Dict[str, Any]]:
    runs = (
        db.query(BenchmarkRunRecord)
        .order_by(BenchmarkRunRecord.created_at.desc())
        .limit(limit)
        .all()
    )
    output: List[Dict[str, Any]] = []
    for r in runs:
        try:
            details = json.loads(r.details_json)
        except Exception:
            details = []
        output.append(
            {
                "id": r.id,
                "dataset_id": r.dataset_id,
                "total_questions": r.total_questions,
                "sql_success_rate": r.sql_success_rate,
                "answer_correctness_rate": r.answer_correctness_rate,
                "retry_recovery_rate": r.retry_recovery_rate,
                "avg_agent_steps": r.avg_agent_steps,
                "avg_sql_execution_ms": r.avg_sql_execution_ms,
                "avg_response_ms": r.avg_response_ms,
                "created_at": r.created_at,
                "details": details,
            }
        )
    return output