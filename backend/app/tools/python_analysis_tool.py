from typing import Any, Dict, List
import numpy as np
import pandas as pd


def _clean_float(val: Any) -> float | None:
    if val is None:
        return None
    try:
        f = float(val)
        return None if not np.isfinite(f) else round(f, 4)
    except (TypeError, ValueError):
        return None


def analyze_query_results(
    columns: List[str],
    rows: List[Dict[str, Any]],
    question: str,
) -> Dict[str, Any]:
    if not rows:
        return {
            "summary": "The SQL query ran successfully but returned 0 rows for this question.",
            "row_count": 0,
            "numeric_stats": {},
            "outliers": [],
            "percentage_changes": [],
        }

    df = pd.DataFrame(rows)
    numeric_cols: List[str] = []
    categorical_cols: List[str] = []

    for col in df.columns:
        series = df[col]
        coerced = pd.to_numeric(series, errors="coerce")
        non_null_orig = series.notna().sum()
        if non_null_orig > 0 and (coerced.notna().sum() / non_null_orig) >= 0.8:
            df[col] = coerced
            numeric_cols.append(col)
        else:
            categorical_cols.append(col)

    numeric_stats: Dict[str, Dict[str, Any]] = {}
    outliers: List[Dict[str, Any]] = []
    pct_changes: List[Dict[str, Any]] = []

    for col in numeric_cols:
        s = df[col].dropna()
        if s.empty:
            continue

        total_val = _clean_float(s.sum())
        avg_val = _clean_float(s.mean())
        min_val = _clean_float(s.min())
        max_val = _clean_float(s.max())

        numeric_stats[col] = {
            "count": int(s.count()),
            "sum": total_val,
            "mean": avg_val,
            "min": min_val,
            "max": max_val,
        }

        if len(s) >= 2:
            pct_series = s.pct_change().dropna()
            if not pct_series.empty:
                latest_pct = _clean_float(pct_series.iloc[-1] * 100.0)
                if latest_pct is not None:
                    pct_changes.append({"column": col, "latest_pct_change": latest_pct})

        if len(s) >= 4:
            q1 = float(s.quantile(0.25))
            q3 = float(s.quantile(0.75))
            iqr = q3 - q1
            if iqr > 0:
                lower = q1 - 1.5 * iqr
                upper = q3 + 1.5 * iqr
                outlier_mask = (df[col] < lower) | (df[col] > upper)
                for idx, r in df[outlier_mask].iterrows():
                    label = str(r[categorical_cols[0]]) if categorical_cols else f"row_{idx}"
                    outliers.append(
                        {
                            "column": col,
                            "label": label,
                            "value": _clean_float(r[col]),
                        }
                    )

    # Build concise natural-language summary
    parts: List[str] = [f"Returned {len(rows)} row(s)."]

    if categorical_cols and numeric_cols:
        cat_c = categorical_cols[0]
        num_c = numeric_cols[0]
        ranked = df.dropna(subset=[num_c]).sort_values(by=num_c, ascending=False)
        if not ranked.empty:
            top_row = ranked.iloc[0]
            top_val = _clean_float(top_row[num_c])
            parts.append(f"Highest {num_c} is '{top_row[cat_c]}' at {top_val}.")
            if len(ranked) > 1:
                bot_row = ranked.iloc[-1]
                bot_val = _clean_float(bot_row[num_c])
                parts.append(f"Lowest is '{bot_row[cat_c]}' at {bot_val}.")
    elif numeric_cols:
        primary_num = numeric_cols[0]
        st = numeric_stats.get(primary_num, {})
        if st.get("sum") is not None and len(rows) > 1:
            parts.append(f"Total {primary_num}: {st['sum']}, average: {st['mean']}.")
        elif st.get("mean") is not None:
            parts.append(f"Value for {primary_num}: {st['mean']}.")

    if pct_changes:
        first_pct = pct_changes[0]
        sign = "+" if (first_pct["latest_pct_change"] or 0) >= 0 else ""
        parts.append(f"Latest sequential change in {first_pct['column']}: {sign}{first_pct['latest_pct_change']}%.")

    if outliers:
        parts.append(f"Detected {len(outliers)} IQR outlier(s) in {outliers[0]['column']}.")

    return {
        "summary": " ".join(parts),
        "row_count": len(rows),
        "numeric_stats": numeric_stats,
        "outliers": outliers[:10],
        "percentage_changes": pct_changes,
    }