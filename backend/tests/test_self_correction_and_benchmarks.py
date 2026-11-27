from unittest.mock import patch
from fastapi.testclient import TestClient

from app.database.connection import SessionLocal
from app.database.seed import seed_sample_sales_dataset
from app.evaluation.benchmark_runner import load_benchmark_questions, run_benchmark_suite
from app.main import app
from app.schemas.agent import GeneratedSQLOutput


def test_self_correction_loop_recovers() -> None:
    with TestClient(app) as client:
        seed_resp = client.post("/api/datasets/seed-sample")
        assert seed_resp.status_code == 201
        dataset_id = seed_resp.json()["id"]

        bad_sql = GeneratedSQLOutput(
            sql="SELECT invalid_column FROM sales_data",
            explanation="Initial attempt with invalid column",
            suggested_chart="none",
        )
        fixed_sql = GeneratedSQLOutput(
            sql="SELECT category, ROUND(SUM(revenue), 2) AS total_revenue FROM sales_data GROUP BY category ORDER BY total_revenue DESC",
            explanation="Corrected SQL using category and revenue",
            suggested_chart="bar",
            x_column="category",
            y_column="total_revenue",
        )

        with (
            patch("app.agent.orchestrator.generate_sql_query", return_value=bad_sql),
            patch("app.agent.self_corrector.generate_sql_query", return_value=fixed_sql),
        ):
            resp = client.post(
                "/api/chat/query",
                json={"dataset_id": dataset_id, "question": "Total revenue by category"},
            )

        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "success"
        assert data["attempts"] == 2
        assert data["retry_count"] == 1
        assert data["row_count"] >= 1


def test_benchmark_suite_has_50_questions_and_runs() -> None:
    questions = load_benchmark_questions()
    assert len(questions) == 50

    db = SessionLocal()
    try:
        ds = seed_sample_sales_dataset(db=db)
        mocked_outputs = [
            GeneratedSQLOutput(
                sql=str(q["expected_sql"]),
                explanation="Deterministic benchmark test SQL",
                suggested_chart="bar",
            )
            for q in questions[:5]
        ]
        with patch("app.agent.orchestrator.generate_sql_query", side_effect=mocked_outputs):
            summary = run_benchmark_suite(db=db, dataset_id=ds.id, limit=5)

        assert summary["total_questions"] == 5
        assert 0.0 <= summary["sql_success_rate"] <= 100.0
        assert 0.0 <= summary["answer_correctness_rate"] <= 100.0
        assert summary["avg_agent_steps"] > 0
    finally:
        db.close()

    with TestClient(app) as client:
        results_resp = client.get("/api/benchmarks/results")
        assert results_resp.status_code == 200
        assert len(results_resp.json()) >= 1