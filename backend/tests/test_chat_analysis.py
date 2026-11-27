from unittest.mock import patch
from fastapi.testclient import TestClient
from app.main import app
from app.schemas.agent import GeneratedSQLOutput


def test_chat_query_and_history() -> None:
    mocked = GeneratedSQLOutput(
        sql="SELECT category, ROUND(SUM(revenue), 2) AS total_revenue FROM sales_data GROUP BY category ORDER BY total_revenue DESC",
        explanation="Aggregated revenue by category.",
        suggested_chart="bar",
        x_column="category",
        y_column="total_revenue",
    )

    with TestClient(app) as client:
        seed_resp = client.post("/api/datasets/seed-sample")
        assert seed_resp.status_code == 201
        dataset_id = seed_resp.json()["id"]

        with patch("app.agent.orchestrator.generate_sql_query", return_value=mocked):
            chat_resp = client.post(
                "/api/chat/query",
                json={"dataset_id": dataset_id, "question": "What is the total revenue by category?"},
            )
        assert chat_resp.status_code == 200
        body = chat_resp.json()
        assert body["status"] == "success"
        assert body["row_count"] >= 1
        assert body["chart"] is not None
        assert body["chart"]["type"] in ("bar", "line", "pie", "scatter", "area")

        hist_resp = client.get("/api/queries/history")
        assert hist_resp.status_code == 200
        assert len(hist_resp.json()) >= 1

        detail_resp = client.get(f"/api/queries/{body['query_id']}")
        assert detail_resp.status_code == 200
        assert detail_resp.json()["question"] == "What is the total revenue by category?"