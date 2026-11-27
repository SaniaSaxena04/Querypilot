from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_csv_upload_and_schema() -> None:
    csv_content = (
        "Order ID,Product Name,Revenue,Revenue\n"
        "1,Widget A,100.5,200.0\n"
        "2,Widget B,,150.0\n"
    ).encode("utf-8")

    response = client.post(
        "/api/datasets/upload",
        files={"file": ("test_orders.csv", csv_content, "text/csv")},
        data={"table_name": "my Orders!", "dataset_name": "Test Orders"},
    )
    assert response.status_code == 201
    data = response.json()
    assert data["table_name"] == "my_orders"
    assert data["row_count"] == 2
    assert data["column_count"] == 4
    col_names = [c["name"] for c in data["columns"]]
    assert "revenue" in col_names
    assert "revenue_1" in col_names

    schema_resp = client.get(f"/api/datasets/{data['id']}/schema")
    assert schema_resp.status_code == 200
    assert len(schema_resp.json()["preview_rows"]) == 2


def test_seed_sample_dataset() -> None:
    response = client.post("/api/datasets/seed-sample")
    assert response.status_code == 201
    payload = response.json()
    assert payload["table_name"] == "sales_data"
    assert payload["row_count"] == 30
    assert payload["column_count"] == 9