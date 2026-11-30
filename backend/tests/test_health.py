"""Tests for root and health endpoints plus CORS configuration."""

from fastapi.testclient import TestClient

from app.config import settings


def test_root_endpoint(client: TestClient) -> None:
    response = client.get("/")
    assert response.status_code == 200
    payload = response.json()
    assert payload["app"] == settings.APP_NAME
    assert payload["docs"] == "/docs"
    assert payload["health"] == "/api/health"


def test_health_endpoints_return_connected_db(client: TestClient) -> None:
    for path in ("/health", "/api/health"):
        response = client.get(path)
        assert response.status_code == 200
        payload = response.json()
        assert payload == {
            "status": "ok",
            "app": settings.APP_NAME,
            "environment": settings.APP_ENV,
            "database": "connected",
        }


def test_cors_allows_configured_frontend_origin(client: TestClient) -> None:
    origin = settings.CORS_ORIGINS[0]
    response = client.options(
        "/api/health",
        headers={
            "Origin": origin,
            "Access-Control-Request-Method": "GET",
        },
    )
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == origin
    assert response.headers.get("access-control-allow-credentials") == "true"
