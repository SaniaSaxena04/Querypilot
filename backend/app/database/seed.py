import json
from pathlib import Path
from typing import Optional
from sqlalchemy.orm import Session

from app.config import BACKEND_DIR
from app.database.connection import rw_engine
from app.database.models import DatasetRecord
from app.services.csv_ingestion import parse_and_load_csv, serialize_columns_json


DEFAULT_SAMPLE_CSV = BACKEND_DIR.parent / "sample_data" / "sales.csv"


def seed_sample_sales_dataset(
    db: Session,
    csv_path: Optional[Path] = None,
    dataset_name: str = "Sample Sales Dataset",
    table_name: str = "sales_data",
) -> DatasetRecord:
    target_csv = csv_path or DEFAULT_SAMPLE_CSV
    if not target_csv.exists():
        raise FileNotFoundError(f"Sample CSV not found at {target_csv}")

    existing = db.query(DatasetRecord).filter(DatasetRecord.table_name == table_name).first()
    csv_bytes = target_csv.read_bytes()

    safe_table, row_count, col_count, column_infos, _preview = parse_and_load_csv(
        csv_bytes=csv_bytes,
        table_name=table_name,
        engine=rw_engine,
    )

    schema_str = serialize_columns_json(column_infos)

    if existing:
        existing.name = dataset_name
        existing.table_name = safe_table
        existing.row_count = row_count
        existing.column_count = col_count
        existing.schema_json = schema_str
        db.commit()
        db.refresh(existing)
        return existing

    record = DatasetRecord(
        name=dataset_name,
        table_name=safe_table,
        source_type="csv",
        row_count=row_count,
        column_count=col_count,
        schema_json=schema_str,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record