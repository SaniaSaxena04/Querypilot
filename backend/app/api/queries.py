from datetime import datetime
import json
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.database.models import QueryLogRecord
from app.schemas.agent import AgentActivityStep

router = APIRouter(prefix="/queries", tags=["queries"])


class QueryHistoryItem(BaseModel):
    id: int
    dataset_id: Optional[int]
    question: str
    status: str
    final_sql: Optional[str]
    attempts: int
    retry_count: int
    row_returned_count: int
    sql_execution_ms: float
    total_response_ms: float
    created_at: datetime


class QueryDetailResponse(BaseModel):
    id: int
    dataset_id: Optional[int]
    question: str
    initial_sql: Optional[str]
    final_sql: Optional[str]
    status: str
    attempts: int
    retry_count: int
    error_message: Optional[str]
    answer_summary: Optional[str]
    row_returned_count: int
    sql_execution_ms: float
    total_response_ms: float
    step_count: int
    activity_steps: List[AgentActivityStep]
    chart: Optional[Dict[str, Any]]
    created_at: datetime


@router.get("/history", response_model=List[QueryHistoryItem])
def get_query_history(
    limit: int = Query(default=50, ge=1, le=200),
    dataset_id: Optional[int] = Query(default=None),
    db: Session = Depends(get_db),
) -> List[QueryHistoryItem]:
    q = db.query(QueryLogRecord)
    if dataset_id is not None:
        q = q.filter(QueryLogRecord.dataset_id == dataset_id)
    records = q.order_by(QueryLogRecord.created_at.desc()).limit(limit).all()

    return [
        QueryHistoryItem(
            id=r.id,
            dataset_id=r.dataset_id,
            question=r.question,
            status=r.status,
            final_sql=r.final_sql,
            attempts=r.attempts,
            retry_count=r.retry_count,
            row_returned_count=r.row_returned_count,
            sql_execution_ms=r.sql_execution_ms,
            total_response_ms=r.total_response_ms,
            created_at=r.created_at,
        )
        for r in records
    ]


@router.get("/{query_id}", response_model=QueryDetailResponse)
def get_query_detail(query_id: int, db: Session = Depends(get_db)) -> QueryDetailResponse:
    record = db.query(QueryLogRecord).filter(QueryLogRecord.id == query_id).first()
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Query log {query_id} not found.",
        )

    steps: List[AgentActivityStep] = []
    try:
        raw_steps = json.loads(record.activity_json)
        steps = [AgentActivityStep(**item) for item in raw_steps]
    except Exception:
        steps = []

    chart_obj: Optional[Dict[str, Any]] = None
    if record.chart_json:
        try:
            chart_obj = json.loads(record.chart_json)
        except Exception:
            chart_obj = None

    return QueryDetailResponse(
        id=record.id,
        dataset_id=record.dataset_id,
        question=record.question,
        initial_sql=record.initial_sql,
        final_sql=record.final_sql,
        status=record.status,
        attempts=record.attempts,
        retry_count=record.retry_count,
        error_message=record.error_message,
        answer_summary=record.answer_summary,
        row_returned_count=record.row_returned_count,
        sql_execution_ms=record.sql_execution_ms,
        total_response_ms=record.total_response_ms,
        step_count=record.step_count,
        activity_steps=steps,
        chart=chart_obj,
        created_at=record.created_at,
    )