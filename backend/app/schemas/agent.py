from datetime import datetime
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


ActivityStatus = Literal["pending", "running", "success", "failed"]


class AgentActivityStep(BaseModel):
    step_number: int = Field(ge=1)
    action: str
    description: str
    status: ActivityStatus = "pending"
    timestamp: datetime
    duration_ms: Optional[float] = None


class GeneratedSQLOutput(BaseModel):
    sql: str = Field(description="Single read-only SQLite SELECT query.")
    explanation: str = Field(description="Concise reason why this SQL answers the question.")
    suggested_chart: Literal["bar", "line", "pie", "scatter", "area", "none"] = "none"
    x_column: Optional[str] = None
    y_column: Optional[str] = None


class ChatQueryRequest(BaseModel):
    dataset_id: int
    question: str = Field(min_length=1, max_length=2000)


class ChatQueryResponse(BaseModel):
    query_id: Optional[int] = None
    dataset_id: int
    question: str
    status: Literal["success", "failed"]
    answer: str
    initial_sql: Optional[str] = None
    final_sql: Optional[str] = None
    attempts: int = 0
    retry_count: int = 0
    error_message: Optional[str] = None
    columns: List[str] = Field(default_factory=list)
    rows: List[Dict[str, Any]] = Field(default_factory=list)
    row_count: int = 0
    sql_execution_ms: float = 0.0
    total_response_ms: float = 0.0
    activity_steps: List[AgentActivityStep] = Field(default_factory=list)
    chart: Optional[Dict[str, Any]] = None