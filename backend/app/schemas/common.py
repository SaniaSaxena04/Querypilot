from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str = "ok"
    app_env: str
    database_connected: bool
    gemini_configured: bool
    timestamp: datetime


class DashboardStatsResponse(BaseModel):
    connected_datasets: int = Field(ge=0)
    total_rows_analyzed: int = Field(ge=0)
    queries_executed: int = Field(ge=0)
    query_success_rate: float = Field(ge=0.0, le=100.0)


class ApiErrorResponse(BaseModel):
    detail: str
    code: Optional[str] = None
    extra: Optional[Dict[str, Any]] = None
    columns: List[str] = Field(default_factory=list)