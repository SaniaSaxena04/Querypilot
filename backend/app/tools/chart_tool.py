from typing import Any, Dict, List, Optional
import pandas as pd

from app.schemas.agent import GeneratedSQLOutput


SUPPORTED_CHARTS = {"bar", "line", "pie", "scatter", "area"}


def build_chart_spec(
    columns: List[str],
    rows: List[Dict[str, Any]],
    generated: GeneratedSQLOutput,
    question: str,
) -> Optional[Dict[str, Any]]:
    if not rows or len(columns) < 2:
        return None

    chart_type = generated.suggested_chart
    if chart_type == "none":
        q_lower = question.lower()
        if any(k in q_lower for k in ("trend", "monthly", "over time", "by month")):
            chart_type = "line"
        elif any(k in q_lower for k in ("share", "distribution", "proportion", "pie")):
            chart_type = "pie"
        elif any(k in q_lower for k in ("by ", "each ", "top ", "compare", "region", "category")):
            chart_type = "bar"
        else:
            return None

    if chart_type not in SUPPORTED_CHARTS:
        return None

    df = pd.DataFrame(rows)
    numeric_cols: List[str] = []
    non_numeric_cols: List[str] = []

    for col in columns:
        coerced = pd.to_numeric(df[col], errors="coerce")
        if df[col].notna().sum() > 0 and (coerced.notna().sum() / df[col].notna().sum()) >= 0.8:
            df[col] = coerced
            numeric_cols.append(col)
        else:
            non_numeric_cols.append(col)

    x_key = generated.x_column if generated.x_column in columns else None
    y_key = generated.y_column if generated.y_column in columns else None

    if chart_type == "scatter":
        if len(numeric_cols) < 2:
            return None
        x_key = x_key if x_key in numeric_cols else numeric_cols[0]
        y_key = y_key if (y_key in numeric_cols and y_key != x_key) else numeric_cols[1]
    else:
        if not x_key:
            x_key = non_numeric_cols[0] if non_numeric_cols else columns[0]
        if not y_key:
            y_key = next((c for c in numeric_cols if c != x_key), numeric_cols[0] if numeric_cols else None)

    if not x_key or not y_key:
        return None

    chart_data: List[Dict[str, Any]] = []
    for _, r in df.head(50).iterrows():
        x_val = r[x_key]
        y_val = r[y_key]
        if pd.isna(x_val) or pd.isna(y_val):
            continue
        chart_data.append(
            {
                x_key: str(x_val) if x_key in non_numeric_cols else x_val,
                y_key: float(y_val) if isinstance(y_val, (int, float)) else y_val,
            }
        )

    if len(chart_data) < 2 and chart_type != "pie":
        return None

    return {
        "type": chart_type,
        "title": f"{y_key} by {x_key}",
        "x_key": x_key,
        "y_key": y_key,
        "data": chart_data,
    }