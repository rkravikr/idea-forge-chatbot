"""Cross-cutting Phase 12 QA tests for UUID validation, CORS exposure, and edge cases."""

from fastapi.testclient import TestClient


def _register_and_login(client: TestClient, email: str) -> None:
    res = client.post(
        "/api/auth/register",
        json={"name": "QA Tester", "email": email, "password": "Password123!"},
    )
    assert res.status_code == 201


def test_malformed_uuids_return_clean_422_validation_errors(client: TestClient) -> None:
    _register_and_login(client, "qa_uuid@example.com")

    bad_id = "not-a-valid-uuid"
    assert client.get(f"/api/sessions/{bad_id}").status_code == 422
    assert client.get(f"/api/sessions/{bad_id}/messages").status_code == 422
    assert client.get(f"/api/sessions/{bad_id}/ideas").status_code == 422
    assert client.get(f"/api/sessions/{bad_id}/mindmap").status_code == 422
    assert client.get(f"/api/export/{bad_id}/markdown").status_code == 422
    assert client.patch(f"/api/ideas/{bad_id}", json={"status": "raw"}).status_code == 422


def test_cors_exposes_content_disposition_for_browser_exports(client: TestClient) -> None:
    _register_and_login(client, "qa_cors@example.com")
    sess_id = client.post("/api/sessions", json={"title": "CORS Export Check"}).json()["id"]

    res = client.get(
        f"/api/export/{sess_id}/markdown",
        headers={"Origin": "http://localhost:3000"},
    )
    assert res.status_code == 200
    exposed = res.headers.get("access-control-expose-headers", "")
    assert "content-disposition" in exposed.lower()
