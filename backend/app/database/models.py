from datetime import datetime, timezone
from typing import Optional
from sqlalchemy import Boolean, DateTime, Float, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database.connection import Base


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class DatasetRecord(Base):
    __tablename__ = "qp_datasets"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    table_name: Mapped[str] = mapped_column(String(128), unique=True, nullable=False, index=True)
    source_type: Mapped[str] = mapped_column(String(32), default="csv", nullable=False)
    row_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    column_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    schema_json: Mapped[str] = mapped_column(Text, default="[]", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)


class QueryLogRecord(Base):
    __tablename__ = "qp_query_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    dataset_id: Mapped[Optional[int]] = mapped_column(Integer, nullable=True, index=True)
    question: Mapped[str] = mapped_column(Text, nullable=False)
    initial_sql: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    final_sql: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String(32), default="pending", nullable=False)
    attempts: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    retry_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    error_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    answer_summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    row_returned_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    sql_execution_ms: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    total_response_ms: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    step_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    activity_json: Mapped[str] = mapped_column(Text, default="[]", nullable=False)
    chart_json: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)


class BenchmarkRunRecord(Base):
    __tablename__ = "qp_benchmark_runs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    dataset_id: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    total_questions: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    sql_success_rate: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    answer_correctness_rate: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    retry_recovery_rate: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    avg_agent_steps: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    avg_sql_execution_ms: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    avg_response_ms: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    is_complete: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    details_json: Mapped[str] = mapped_column(Text, default="[]", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)