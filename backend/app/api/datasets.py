from typing import List, Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database.connection import get_db, get_read_only_connection, rw_engine
from app.database.models import DatasetRecord
from app.database.seed import seed_sample_sales_dataset
from app.schemas.dataset import (
    DatasetSchemaResponse,
    DatasetSummary,
    DatasetUploadResponse,
)
from app.services.csv_ingestion import (
    deserialize_columns_json,
    parse_and_load_csv,
    serialize_columns_json,
)
from app.utils.identifiers import sanitize_identifier

router = APIRouter(prefix="/datasets", tags=["datasets"])


@router.post("/upload", response_model=DatasetUploadResponse, status_code=status.HTTP_201_CREATED)
async def upload_csv_dataset(
    file: UploadFile = File(...),
    table_name: Optional[str] = Form(default=None),
    dataset_name: Optional[str] = Form(default=None),
    db: Session = Depends(get_db),
) -> DatasetUploadResponse:
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only .csv files are supported.",
        )

    csv_bytes = await file.read()
    if len(csv_bytes) > 25 * 1024 * 1024:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="CSV file exceeds maximum allowed size of 25 MB.",
        )

    raw_base = file.filename.rsplit(".", 1)[0]
    requested_table = table_name.strip() if table_name and table_name.strip() else raw_base
    safe_table = sanitize_identifier(requested_table, fallback="uploaded_dataset")
    display_name = dataset_name.strip() if dataset_name and dataset_name.strip() else raw_base

    try:
        final_table, row_count, col_count, column_infos, preview_rows = parse_and_load_csv(
            csv_bytes=csv_bytes,
            table_name=safe_table,
            engine=rw_engine,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    existing = db.query(DatasetRecord).filter(DatasetRecord.table_name == final_table).first()
    schema_json = serialize_columns_json(column_infos)

    if existing:
        existing.name = display_name
        existing.row_count = row_count
        existing.column_count = col_count
        existing.schema_json = schema_json
        db.commit()
        db.refresh(existing)
        record = existing
    else:
        record = DatasetRecord(
            name=display_name,
            table_name=final_table,
            source_type="csv",
            row_count=row_count,
            column_count=col_count,
            schema_json=schema_json,
        )
        db.add(record)
        db.commit()
        db.refresh(record)

    return DatasetUploadResponse(
        id=record.id,
        name=record.name,
        table_name=record.table_name,
        source_type=record.source_type,
        row_count=record.row_count,
        column_count=record.column_count,
        columns=column_infos,
        preview_rows=preview_rows,
        created_at=record.created_at,
    )


@router.get("", response_model=List[DatasetSummary])
def list_datasets(db: Session = Depends(get_db)) -> List[DatasetSummary]:
    records = db.query(DatasetRecord).order_by(DatasetRecord.created_at.desc()).all()
    return [
        DatasetSummary(
            id=r.id,
            name=r.name,
            table_name=r.table_name,
            source_type=r.source_type,
            row_count=r.row_count,
            column_count=r.column_count,
            created_at=r.created_at,
        )
        for r in records
    ]


@router.get("/{dataset_id}/schema", response_model=DatasetSchemaResponse)
def get_dataset_schema(dataset_id: int, db: Session = Depends(get_db)) -> DatasetSchemaResponse:
    record = db.query(DatasetRecord).filter(DatasetRecord.id == dataset_id).first()
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Dataset with id {dataset_id} not found.",
        )

    columns = deserialize_columns_json(record.schema_json)
    safe_table = sanitize_identifier(record.table_name)
    preview_rows = []

    try:
        with get_read_only_connection() as conn:
            result = conn.execute(text(f'SELECT * FROM "{safe_table}" LIMIT 15'))
            rows = result.mappings().all()
            preview_rows = [dict(row) for row in rows]
    except Exception:
        preview_rows = []

    return DatasetSchemaResponse(
        id=record.id,
        name=record.name,
        table_name=record.table_name,
        source_type=record.source_type,
        row_count=record.row_count,
        column_count=record.column_count,
        columns=columns,
        preview_rows=preview_rows,
    )


@router.post("/seed-sample", response_model=DatasetSummary, status_code=status.HTTP_201_CREATED)
def seed_sample_endpoint(db: Session = Depends(get_db)) -> DatasetSummary:
    try:
        record = seed_sample_sales_dataset(db=db)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc

    return DatasetSummary(
        id=record.id,
        name=record.name,
        table_name=record.table_name,
        source_type=record.source_type,
        row_count=record.row_count,
        column_count=record.column_count,
        created_at=record.created_at,
    )