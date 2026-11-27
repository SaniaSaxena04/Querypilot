from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class ColumnSchemaInfo(BaseModel):
    name: str
    original_name: str
    dtype: str
    sql_type: str
    nullable: bool
    null_count: int
    sample_values: List[Any] = Field(default_factory=list)


class DatasetUploadResponse(BaseModel):
    id: int
    name: str
    table_name: str
    source_type: str
    row_count: int
    column_count: int
    columns: List[ColumnSchemaInfo]
    preview_rows: List[Dict[str, Any]]
    created_at: datetime


class DatasetSummary(BaseModel):
    id: int
    name: str
    table_name: str
    source_type: str
    row_count: int
    column_count: int
    created_at: datetime


class DatasetSchemaResponse(BaseModel):
    id: int
    name: str
    table_name: str
    source_type: str
    row_count: int
    column_count: int
    columns: List[ColumnSchemaInfo]
    preview_rows: List[Dict[str, Any]]