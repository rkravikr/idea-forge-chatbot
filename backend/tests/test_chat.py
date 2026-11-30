"""Tests for SSE chat streaming, message persistence, and paid-model blocking."""

import json

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.models.message import Message, MessageRole
from app.models.session import BrainstormSession
from app.schemas.model import FreeModelInfo
from app.services.ai_service import FREE_ROUTER_MODEL


def _register_and_login(client: TestClient, email: str) -> None:
    res = client.post(
        "/api/auth/register",
        json={"name": "Chat Tester", "email": email, "password": "Password123!"},
    )
    assert res.status_code == 201


def _parse_sse(raw_text: str) -> list[tuple[str, dict]]:
    events: list[tuple[str, dict]] = []
    for block in raw_text.strip().split("\n\n"):
        if not block.strip():
            continue
        evt_name = ""
        data_line = ""
        for line in block.splitlines():
            if line.startswith("event:"):
                evt_name = line.split(":", 1)[1].strip()
            elif line.startswith("data:"):
                data_line = line.split(":", 1)[1].strip()
        if evt_name and data_line:
            events.append((evt_name, json.loads(data_line)))
    return events


def test_chat_stream_requires_authentication(client: TestClient) -> None:
    res = client.post("/api/chat/stream", json={"message": "Ideas please"})
    assert res.status_code == 401


def test_chat_stream_returns_503_without_api_key(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _register_and_login(client, "nokey@example.com")
    monkeypatch.setattr(settings, "OPENROUTER_API_KEY", "")
    res = client.post("/api/chat/stream", json={"message": "Ideas please"})
    assert res.status_code == 503


def test_chat_stream_blocks_paid_model_before_creating_session(
    client: TestClient,
    db_session: Session,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _register_and_login(client, "paidblock@example.com")
    monkeypatch.setattr(settings, "OPENROUTER_API_KEY", "sk-or-test-key")

    async def fake_fetch(*, force_refresh: bool = False):
        return [
            FreeModelInfo(
                id="google/gemma-4-31b-it:free",
                name="Gemma 4 31B",
                tier="S",
                summary="Test",
            ),
            FreeModelInfo(
                id=FREE_ROUTER_MODEL,
                name="Free Router",
                tier="Auto",
                summary="Test",
            ),
        ], True

    monkeypatch.setattr("app.routers.chat.fetch_free_models", fake_fetch)

    res = client.post(
        "/api/chat/stream",
        json={"message": "Ideas please", "model": "openai/gpt-4o"},
    )
    assert res.status_code == 400
    assert "blocked non-free model" in res.json()["detail"].lower()
    assert db_session.scalars(select(BrainstormSession)).all() == []


def test_chat_stream_creates_session_streams_sse_and_persists_history(
    client: TestClient,
    db_session: Session,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _register_and_login(client, "stream@example.com")
    monkeypatch.setattr(settings, "OPENROUTER_API_KEY", "sk-or-test-key")

    catalog = [
        FreeModelInfo(
            id="google/gemma-4-31b-it:free",
            name="Gemma 4 31B",
            tier="S",
            summary="Test",
        ),
        FreeModelInfo(
            id=FREE_ROUTER_MODEL,
            name="Free Router",
            tier="Auto",
            summary="Test",
        ),
    ]

    async def fake_fetch(*, force_refresh: bool = False):
        return catalog, True

    captured_messages: list[list[dict[str, str]]] = []

    async def fake_stream_completion(*, messages, requested_model=None, **_kwargs):
        captured_messages.append(messages)
        yield {"type": "meta", "model": "google/gemma-4-31b-it:free", "fallback_used": False}
        yield {"type": "token", "content": "1. **Solar Canopy** — "}
        yield {"type": "token", "content": "Modular urban shade."}

    monkeypatch.setattr("app.routers.chat.fetch_free_models", fake_fetch)
    monkeypatch.setattr("app.routers.chat.stream_free_completion", fake_stream_completion)

    first_res = client.post(
        "/api/chat/stream",
        json={"message": "Brainstorm clean energy micro-products", "model": "auto"},
    )
    assert first_res.status_code == 200
    events = _parse_sse(first_res.text)
    event_names = [name for name, _ in events]
    assert "meta" in event_names
    assert "token" in event_names
    assert event_names[-1] == "done"

    done_payload = events[-1][1]
    session_id = done_payload["session_id"]
    assert done_payload["model"] == "google/gemma-4-31b-it:free"

    history_res = client.get(f"/api/sessions/{session_id}/messages")
    assert history_res.status_code == 200
    history_payload = history_res.json()
    assert len(history_payload["messages"]) == 2
    assert history_payload["messages"][0]["role"] == MessageRole.USER.value
    assert history_payload["messages"][1]["role"] == MessageRole.ASSISTANT.value
    assert history_payload["messages"][1]["content"] == "1. **Solar Canopy** — Modular urban shade."
    assert history_payload["messages"][1]["metadata"]["model"] == "google/gemma-4-31b-it:free"

    # Follow-up message reuses session and includes prior conversation in AI context
    second_res = client.post(
        "/api/chat/stream",
        json={"session_id": session_id, "message": "Expand on idea 1"},
    )
    assert second_res.status_code == 200
    assert len(captured_messages) == 2
    assert len(captured_messages[1]) == 4  # system + user1 + assistant1 + user2

    stored_msgs = db_session.scalars(
        select(Message).order_by(Message.order_index.asc())
    ).all()
    assert [m.order_index for m in stored_msgs] == [1, 2, 3, 4]


def test_session_messages_blocks_cross_user_access(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _register_and_login(client, "owner@example.com")
    monkeypatch.setattr(settings, "OPENROUTER_API_KEY", "sk-or-test-key")

    async def fake_fetch(*, force_refresh: bool = False):
        return [
            FreeModelInfo(
                id="google/gemma-4-31b-it:free",
                name="Gemma 4 31B",
                tier="S",
                summary="Test",
            )
        ], True

    async def fake_stream_completion(**_kwargs):
        yield {"type": "meta", "model": "google/gemma-4-31b-it:free", "fallback_used": False}
        yield {"type": "token", "content": "Private idea"}

    monkeypatch.setattr("app.routers.chat.fetch_free_models", fake_fetch)
    monkeypatch.setattr("app.routers.chat.stream_free_completion", fake_stream_completion)

    res = client.post("/api/chat/stream", json={"message": "Secret project"})
    session_id = _parse_sse(res.text)[-1][1]["session_id"]

    client.post("/api/auth/logout")
    _register_and_login(client, "other@example.com")

    forbidden_history = client.get(f"/api/sessions/{session_id}/messages")
    assert forbidden_history.status_code == 404
