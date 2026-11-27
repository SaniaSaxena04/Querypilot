import re
from typing import Iterable, List, Set

SQL_RESERVED_WORDS: Set[str] = {
    "select", "from", "where", "table", "index", "insert", "update", "delete",
    "drop", "alter", "create", "group", "order", "by", "having", "limit",
    "offset", "join", "on", "as", "and", "or", "not", "null", "true", "false",
    "distinct", "case", "when", "then", "else", "end", "in", "between", "like",
}


def sanitize_identifier(raw_name: str, fallback: str = "col") -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9_]+", "_", (raw_name or "").strip().lower())
    cleaned = re.sub(r"_+", "_", cleaned).strip("_")
    if not cleaned:
        cleaned = fallback
    if cleaned[0].isdigit():
        cleaned = f"col_{cleaned}"
    if cleaned in SQL_RESERVED_WORDS:
        cleaned = f"{cleaned}_col"
    return cleaned[:60]


def deduplicate_identifiers(raw_names: Iterable[str], prefix: str = "col") -> List[str]:
    seen: Set[str] = set()
    result: List[str] = []
    for idx, raw in enumerate(raw_names):
        base = sanitize_identifier(raw, fallback=f"{prefix}_{idx + 1}")
        candidate = base
        counter = 2
        while candidate in seen:
            suffix = f"_{counter}"
            candidate = f"{base[: 60 - len(suffix)]}{suffix}"
            counter += 1
        seen.add(candidate)
        result.append(candidate)
    return result