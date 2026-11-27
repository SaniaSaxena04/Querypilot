from datetime import datetime
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.evaluation.benchmark_runner import list_benchmark_results, run_benchmark_suite

router = APIRouter(prefix="/benchmarks", tags=["benchmarks"])


class BenchmarkRunResponse(BaseModel):
    id: int
    dataset_id: Optional[int]
    total_questions: int
    sql_success_rate: float
    answer_correctness_rate: float
    retry_recovery_rate: float
    avg_agent_steps: float
    avg_sql_execution_ms: float
    avg_response_ms: float
    created_at: datetime
    details: List[Dict[str, Any]]


@router.get("/run", response_model=BenchmarkRunResponse)
def run_benchmarks_endpoint(
    dataset_id: Optional[int] = Query(default=None),
    limit: Optional[int] = Query(default=None, ge=1, le=100),
    db: Session = Depends(get_db),
) -> BenchmarkRunResponse:
    try:
        summary = run_benchmark_suite(db=db, dataset_id=dataset_id, limit=limit)
        return BenchmarkRunResponse(**summary)
    except (ValueError, FileNotFoundError) as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.get("/results", response_model=List[BenchmarkRunResponse])
def get_benchmark_results_endpoint(
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
) -> List[BenchmarkRunResponse]:
    runs = list_benchmark_results(db=db, limit=limit)
    return [BenchmarkRunResponse(**r) for r in runs]