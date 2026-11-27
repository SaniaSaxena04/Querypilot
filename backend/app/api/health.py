from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database.connection import get_db
from app.schemas.common import DashboardStatsResponse, HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
def health_check(db: Session = Depends(get_db)) -> HealthResponse:
    settings = get_settings()
    db_ok = False
    try:
        db.execute(text("SELECT 1"))
        db_ok = True
    except Exception:
        db_ok = False

    gemini_ok = bool(
        settings.gemini_api_key
        and settings.gemini_api_key.strip() not in ("", "your_api_key_here")
    )

    return HealthResponse(
        status="ok" if db_ok else "degraded",
        app_env=settings.app_env,
        database_connected=db_ok,
        gemini_configured=gemini_ok,
        timestamp=datetime.now(timezone.utc),
    )


@router.get("/stats", response_model=DashboardStatsResponse)
def dashboard_stats(db: Session = Depends(get_db)) -> DashboardStatsResponse:
    from app.database.models import DatasetRecord, QueryLogRecord

    datasets = db.query(DatasetRecord).all()
    connected_datasets = len(datasets)
    total_rows_analyzed = sum(d.row_count for d in datasets)

    logs = db.query(QueryLogRecord).all()
    queries_executed = len(logs)
    if queries_executed == 0:
        success_rate = 0.0
    else:
        successful = sum(1 for q in logs if q.status == "success")
        success_rate = round((successful / queries_executed) * 100.0, 2)

    return DashboardStatsResponse(
        connected_datasets=connected_datasets,
        total_rows_analyzed=total_rows_analyzed,
        queries_executed=queries_executed,
        query_success_rate=success_rate,
    )