from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.agent.orchestrator import run_analyst_agent
from app.database.connection import get_db
from app.database.models import DatasetRecord
from app.schemas.agent import ChatQueryRequest, ChatQueryResponse
from app.tools.chart_tool import build_chart_spec
from app.tools.python_analysis_tool import analyze_query_results

router = APIRouter(prefix="/chat", tags=["chat"])


@router.post("/query", response_model=ChatQueryResponse)
def execute_chat_query(payload: ChatQueryRequest, db: Session = Depends(get_db)) -> ChatQueryResponse:
    dataset = db.query(DatasetRecord).filter(DatasetRecord.id == payload.dataset_id).first()
    if not dataset:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Dataset {payload.dataset_id} not found.",
        )

    return run_analyst_agent(
        db=db,
        dataset_id=payload.dataset_id,
        question=payload.question.strip(),
        analyze_fn=analyze_query_results,
        chart_fn=build_chart_spec,
    )