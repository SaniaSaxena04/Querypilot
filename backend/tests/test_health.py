from fastapi.testclient import TestClient
from app.main import app


def test_health_endpoint() -> None:
    with TestClient(app) as client:
        response = client.get("/api/health")
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] in ("ok", "degraded")
    assert payload["database_connected"] is True
    assert "gemini_configured" in payload


def test_stats_endpoint_empty() -> None:
    with TestClient(app) as client:
        response = client.get("/api/stats")
    assert response.status_code == 200
    payload = response.json()
    assert payload["connected_datasets"] >= 0
    assert payload["total_rows_analyzed"] >= 0
    assert payload["queries_executed"] >= 0
    assert 0.0 <= payload["query_success_rate"] <= 100.0