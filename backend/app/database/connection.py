from contextlib import contextmanager
from typing import Generator
from sqlalchemy import create_engine, event
from sqlalchemy.engine import Engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import get_settings


class Base(DeclarativeBase):
    pass


def _configure_sqlite_pragma(dbapi_connection: object, _connection_record: object) -> None:
    cursor = getattr(dbapi_connection, "cursor", None)
    if callable(cursor):
        cur = dbapi_connection.cursor()  # type: ignore[attr-defined]
        cur.execute("PRAGMA foreign_keys=ON;")
        cur.close()


def _create_rw_engine(database_url: str) -> Engine:
    connect_args = {"check_same_thread": False} if database_url.startswith("sqlite") else {}
    engine = create_engine(database_url, connect_args=connect_args, pool_pre_ping=True)
    if database_url.startswith("sqlite"):
        event.listen(engine, "connect", _configure_sqlite_pragma)
    return engine


def _create_ro_engine(database_url: str) -> Engine:
    if database_url.startswith("sqlite"):
        # Use SQLite URI mode=ro for read-only enforcement at the driver level
        if database_url.startswith("sqlite:///"):
            raw_path = database_url.removeprefix("sqlite:///")
            ro_url = f"sqlite:///file:{raw_path}?mode=ro&uri=true"
            return create_engine(
                ro_url,
                connect_args={"check_same_thread": False, "uri": True},
                pool_pre_ping=True,
            )
    return _create_rw_engine(database_url)


settings = get_settings()
rw_engine: Engine = _create_rw_engine(settings.database_url)
SessionLocal = sessionmaker(bind=rw_engine, autoflush=False, autocommit=False, class_=Session)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@contextmanager
def get_read_only_connection():
    ro_engine = _create_ro_engine(get_settings().database_url)
    conn = ro_engine.connect()
    try:
        yield conn
    finally:
        conn.close()
        ro_engine.dispose()


def init_db() -> None:
    from app.database import models  # noqa: F401
    Base.metadata.create_all(bind=rw_engine)