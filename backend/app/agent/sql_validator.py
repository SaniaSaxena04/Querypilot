import re
from typing import List, Optional, Tuple
import sqlglot
from sqlglot import exp


FORBIDDEN_KEYWORDS: Tuple[str, ...] = (
    "INSERT",
    "UPDATE",
    "DELETE",
    "DROP",
    "ALTER",
    "CREATE",
    "TRUNCATE",
    "REPLACE",
    "ATTACH",
    "DETACH",
    "PRAGMA",
    "VACUUM",
    "REINDEX",
    "GRANT",
    "REVOKE",
    "BEGIN",
    "COMMIT",
    "ROLLBACK",
    "SAVEPOINT",
)

FORBIDDEN_AST_TYPES = (
    exp.Insert,
    exp.Update,
    exp.Delete,
    exp.Drop,
    exp.Alter,
    exp.Create,
    exp.Command,
    exp.Pragma,
    exp.Transaction,
    exp.Commit,
    exp.Rollback,
    exp.Set,
)

BLOCKED_TABLE_PREFIXES: Tuple[str, ...] = (
    "sqlite_",
    "pg_catalog",
    "information_schema",
)

BLOCKED_FUNCTIONS: Tuple[str, ...] = (
    "load_extension",
    "sqlite_version",
    "sqlite_source_id",
    "fts5",
    "readfile",
    "writefile",
)


class SQLValidationResult:
    def __init__(self, is_valid: bool, normalized_sql: Optional[str] = None, error: Optional[str] = None):
        self.is_valid = is_valid
        self.normalized_sql = normalized_sql
        self.error = error


def _strip_sql_comments_and_strings(sql: str) -> str:
    without_line_comments = re.sub(r"--[^\r\n]*", " ", sql)
    without_block_comments = re.sub(r"/\*.*?\*/", " ", without_line_comments, flags=re.DOTALL)
    return re.sub(r"'(?:''|[^'])*'", "''", without_block_comments)


def _has_multiple_statements(sql: str) -> bool:
    stripped_literals = _strip_sql_comments_and_strings(sql).strip()
    if stripped_literals.endswith(";"):
        stripped_literals = stripped_literals[:-1].strip()
    return ";" in stripped_literals


def validate_sql_query(
    sql: str,
    allowed_table: Optional[str] = None,
    max_rows: int = 500,
) -> SQLValidationResult:
    if not sql or not sql.strip():
        return SQLValidationResult(is_valid=False, error="Generated SQL query is empty.")

    raw_sql = sql.strip()

    if _has_multiple_statements(raw_sql):
        return SQLValidationResult(
            is_valid=False,
            error="Multiple SQL statements in a single execution are not allowed.",
        )

    scrubbed = _strip_sql_comments_and_strings(raw_sql).upper()
    for kw in FORBIDDEN_KEYWORDS:
        if re.search(rf"\b{kw}\b", scrubbed):
            return SQLValidationResult(
                is_valid=False,
                error=f"Forbidden SQL keyword detected: {kw}. Only read-only SELECT queries are permitted.",
            )

    try:
        parsed_statements = sqlglot.parse(raw_sql, read="sqlite")
    except Exception as exc:
        return SQLValidationResult(
            is_valid=False,
            error=f"SQL syntax parse error: {exc}",
        )

    statements = [stmt for stmt in parsed_statements if stmt is not None]
    if len(statements) != 1:
        return SQLValidationResult(
            is_valid=False,
            error="Expected exactly one SQL SELECT statement.",
        )

    stmt = statements[0]
    if not isinstance(stmt, exp.Select) and not (
        isinstance(stmt, exp.With) and isinstance(stmt.this, exp.Select)
    ):
        return SQLValidationResult(
            is_valid=False,
            error="Only SELECT or CTE WITH...SELECT read-only queries are allowed.",
        )

    for forbidden_node in stmt.find_all(FORBIDDEN_AST_TYPES):
        return SQLValidationResult(
            is_valid=False,
            error=f"Unsafe SQL operation detected ({forbidden_node.key}).",
        )

    # Collect CTE names so references to CTEs are not mistaken for external tables
    cte_names: List[str] = [
        cte.alias_or_name.lower()
        for cte in stmt.find_all(exp.CTE)
        if cte.alias_or_name
    ]

    referenced_tables: List[str] = []
    for table_node in stmt.find_all(exp.Table):
        t_name = (table_node.name or "").strip().lower()
        if not t_name:
            continue
        if any(t_name.startswith(prefix) for prefix in BLOCKED_TABLE_PREFIXES):
            return SQLValidationResult(
                is_valid=False,
                error=f"Access to internal or system table '{t_name}' is forbidden.",
            )
        if t_name in cte_names:
            continue
        referenced_tables.append(t_name)

    if allowed_table:
        expected = allowed_table.strip().lower()
        for t_name in referenced_tables:
            if t_name != expected:
                return SQLValidationResult(
                    is_valid=False,
                    error=f"Query references unauthorized table '{t_name}'. Expected '{expected}'.",
                )

    for func_node in stmt.find_all(exp.Func):
        func_name = (func_node.sql_name() or "").lower()
        if func_name in BLOCKED_FUNCTIONS:
            return SQLValidationResult(
                is_valid=False,
                error=f"SQL function '{func_name}' is restricted for safety.",
            )

    # Enforce LIMIT cap on outer SELECT
    outer_select = stmt.this if isinstance(stmt, exp.With) else stmt
    if isinstance(outer_select, exp.Select):
        existing_limit = outer_select.args.get("limit")
        if existing_limit is None:
            outer_select.set("limit", exp.Limit(expression=exp.Literal.number(max_rows)))
        else:
            limit_expr = existing_limit.expression
            if isinstance(limit_expr, exp.Literal) and limit_expr.is_int:
                val = int(limit_expr.this)
                if val <= 0 or val > max_rows:
                    outer_select.set("limit", exp.Limit(expression=exp.Literal.number(max_rows)))

    normalized = stmt.sql(dialect="sqlite")
    return SQLValidationResult(is_valid=True, normalized_sql=normalized)