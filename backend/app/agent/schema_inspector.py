from typing import List
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database.connection import get_read_only_connection
from app.database.models import DatasetRecord
from app.schemas.dataset import ColumnSchemaInfo
from app.services.csv_ingestion import deserialize_columns_json
from app.utils.identifiers import sanitize_identifier


def inspect_dataset_schema(db: Session, dataset_id: int) -> tuple[DatasetRecord, List[ColumnSchemaInfo], str]:
    dataset = db.query(DatasetRecord).filter(DatasetRecord.id == dataset_id).first()
    if not dataset:
        raise ValueError(f"Dataset with id {dataset_id} does not exist.")

    columns = deserialize_columns_json(dataset.schema_json)
    safe_table = sanitize_identifier(dataset.table_name)

    # Verify live columns via PRAGMA table_info when available
    try:
        with get_read_only_connection() as conn:
            pragma_rows = conn.execute(text(f'PRAGMA table_info("{safe_table}")')).mappings().all()
            live_cols = {r["name"]: str(r["type"]) for r in pragma_rows if "name" in r}
            if live_cols and not columns:
                columns = [
                    ColumnSchemaInfo(
                        name=col_name,
                        original_name=col_name,
                        dtype=col_type or "TEXT",
                        sql_type=col_type or "TEXT",
                        nullable=True,
                        null_count=0,
                        sample_values=[],
                    )
                    for col_name, col_type in live_cols.items()
                ]
    except Exception:
        pass

    lines: List[str] = [f'Table: "{safe_table}" (rows: {dataset.row_count})']
    for col in columns:
        samples_str = ", ".join(repr(v) for v in col.sample_values[:3])
        lines.append(
            f'  - "{col.name}" ({col.sql_type}, nullable={col.nullable}) samples=[{samples_str}]'
        )
    schema_prompt = "\n".join(lines)
    return dataset, columns, schema_prompt