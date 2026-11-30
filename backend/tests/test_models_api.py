"""Tests for OpenRouter free models listing and status routes."""

import pytest
from fastapi.testclient import TestClient

from app.schemas.model import FreeModelInfo
from app.services.ai_service import FREE_ROUTER_MODEL, is_free_model_id


def test_models_endpoint_requires_authentication(client: TestClient) -> None:
    assert client.get("/api/models").status_code == 401


def test_models_endpoint_returns_only_free_models_for_authenticated_user(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    sample_catalog = [
        FreeModelInfo(
            id="google/gemma-4-31b-it:free",
            name="Google: Gemma 4 31B (free)",
            tier="S",
            context_length=262144,
            summary="Test model",
        ),
        FreeModelInfo(
            id=FREE_ROUTER_MODEL,
            name="Free Models Router",
            tier="Auto",
            context_length=200000,
            summary="Router",
        ),
    ]

    async def fake_fetch(*, force_refresh: bool = False):
        return sample_catalog, True

    monkeypatch.setattr("app.routers.models.fetch_free_models", fake_fetch)

    reg = client.post(
        "/api/auth/register",
        json={"name": "Model Tester", "email": "models@example.com", "password": "Password123!"},
    )
    assert reg.status_code == 201

    res = client.get("/api/models")
    assert res.status_code == 200
    payload = res.json()
    assert payload["free_only_enforced"] is True
    assert payload["models"][0]["id"] == "auto"
    for item in payload["models"][1:]:
        assert is_free_model_id(item["id"])
        assert item["is_free_verified"] is True


def test_models_status_endpoint_reports_free_only_mode(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    async def fake_fetch(*, force_refresh: bool = False):
        return [
            FreeModelInfo(
                id=FREE_ROUTER_MODEL,
                name="Free Models Router",
                tier="Auto",
                summary="Router",
            )
        ], True

    monkeypatch.setattr("app.services.ai_service.fetch_free_models", fake_fetch)
    res = client.get("/api/models/status")
    assert res.status_code == 200
    payload = res.json()
    assert payload["free_only_enforced"] is True
    assert payload["reachable"] is True
    assert payload["free_model_count"] == 1
