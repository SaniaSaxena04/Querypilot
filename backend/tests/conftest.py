import pytest
from app.database.connection import init_db


@pytest.fixture(scope="session", autouse=True)
def setup_database_tables() -> None:
    init_db()