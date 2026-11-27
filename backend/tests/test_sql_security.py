from app.agent.sql_validator import validate_sql_query


def test_valid_select_passes_and_adds_limit() -> None:
    res = validate_sql_query("SELECT region, SUM(revenue) FROM sales_data GROUP BY region", allowed_table="sales_data", max_rows=200)
    assert res.is_valid is True
    assert res.normalized_sql is not None
    assert "LIMIT 200" in res.normalized_sql.upper()


def test_destructive_queries_rejected() -> None:
    for bad_sql in [
        "DROP TABLE sales_data",
        "DELETE FROM sales_data WHERE 1=1",
        "UPDATE sales_data SET revenue = 0",
        "INSERT INTO sales_data VALUES (1)",
        "ALTER TABLE sales_data ADD COLUMN x TEXT",
        "ATTACH DATABASE 'evil.db' AS evil",
        "PRAGMA table_info(sales_data)",
    ]:
        res = validate_sql_query(bad_sql, allowed_table="sales_data")
        assert res.is_valid is False, f"Expected rejection for: {bad_sql}"


def test_multiple_statements_and_sqlite_system_tables_rejected() -> None:
    multi = validate_sql_query("SELECT * FROM sales_data; DROP TABLE sales_data;", allowed_table="sales_data")
    assert multi.is_valid is False

    sys_tbl = validate_sql_query("SELECT name FROM sqlite_master WHERE type='table'")
    assert sys_tbl.is_valid is False

    wrong_tbl = validate_sql_query("SELECT * FROM other_table", allowed_table="sales_data")
    assert wrong_tbl.is_valid is False