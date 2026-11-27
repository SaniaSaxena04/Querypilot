from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.benchmarks import router as benchmarks_router
from app.api.chat import router as chat_router
from app.api.datasets import router as datasets_router
from app.api.health import router as health_router
from app.api.queries import router as queries_router
from app.config import get_settings
from app.database.connection import init_db


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="QueryPilot – AI Data Analyst Agent",
        version="0.1.0",
        description="Text-to-SQL AI Data Analyst Agent with safe SQL execution, self-correction, and benchmarking.",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(health_router, prefix="/api")
    app.include_router(datasets_router, prefix="/api")
    app.include_router(chat_router, prefix="/api")
    app.include_router(queries_router, prefix="/api")
    app.include_router(benchmarks_router, prefix="/api")
    return app


app = create_app()