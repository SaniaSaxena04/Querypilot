import math
from typing import Any, Dict, List


def _normalize_scalar(val: Any) -> Any:
    if val is None:
        return None
    if isinstance(val, bool):
        return int(val)
    if isinstance(val, (int, float)):
        return round(float(val), 4)
    text_val = str(val).strip()
    try:
        num = float(text_val.replace(",", ""))
        if math.isfinite(num):
            return round(num, 4)
    except ValueError:
        pass
    return text_val.lower()


def _values_match(a: Any, b: Any, rel_tol: float = 1e-2, abs_tol: float = 0.05) -> bool:
    na = _normalize_scalar(a)
    nb = _normalize_scalar(b)

    if na is None and nb is None:
        return True
    if na is None or nb is None:
        return False

    if isinstance(na, float) and isinstance(nb, float):
        return math.isclose(na, nb, rel_tol=rel_tol, abs_tol=abs_tol)

    return str(na) == str(nb)


def compare_result_sets(
    actual_rows: List[Dict[str, Any]],
    expected_rows: List[Dict[str, Any]],
) -> bool:
    if len(actual_rows) != len(expected_rows):
        return False

    if len(actual_rows) == 0:
        return True

    # Single-cell aggregate shortcut (e.g. scalar sum/avg/count)
    if len(actual_rows) == 1 and len(expected_rows) == 1:
        act_vals = list(actual_rows[0].values())
        exp_vals = list(expected_rows[0].values())
        if len(act_vals) == 1 and len(exp_vals) == 1:
            return _values_match(act_vals[0], exp_vals[0])

    # Multi-row / multi-column normalized value comparison
    def row_signature(row: Dict[str, Any]) -> List[Any]:
        return [_normalize_scalar(v) for v in row.values()]

    act_sigs = sorted([row_signature(r) for r in actual_rows], key=lambda x: [str(i) for i in x])
    exp_sigs = sorted([row_signature(r) for r in expected_rows], key=lambda x: [str(i) for i in x])

    for a_sig, e_sig in zip(act_sigs, exp_sigs):
        if len(a_sig) != len(e_sig):
            return False
        for av, ev in zip(a_sig, e_sig):
            if not _values_match(av, ev):
                return False

    return True