"""Tests for Phase 8 idea extraction, CRUD lifecycle, filters, and security."""

import json
import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.config import settings
from app.models.message import Message, MessageRole
from app.models.session import BrainstormSession
from app.schemas.model import FreeModelInfo
from app.services.idea_service import parse_ideas_heuristic


def _register_and_login(client: TestClient, email: str) -> None:
    res = client.post(
        "/api/auth/register",
        json={"name": "Idea Tester", "email": email, "password": "Password123!"},
    )
    assert res.status_code == 201


def test_ideas_endpoints_require_authentication(client: TestClient) -> None:
    fake_id = str(uuid.uuid4())
    assert client.get(f"/api/sessions/{fake_id}/ideas").status_code == 401
    assert (
        client.post(f"/api/sessions/{fake_id}/ideas", json={"title": "Test"}).status_code == 401
    )
    assert (
        client.post(f"/api/sessions/{fake_id}/ideas/extract", json={}).status_code == 401
    )
    assert client.patch(f"/api/ideas/{fake_id}", json={"status": "refined"}).status_code == 401
    assert client.delete(f"/api/ideas/{fake_id}").status_code == 401


def test_idea_crud_filters_priority_clearing_and_session_count(client: TestClient) -> None:
    _register_and_login(client, "idea_crud@example.com")
    sess_res = client.post("/api/sessions", json={"title": "Eco Packaging"})
    assert sess_res.status_code == 201
    session_id = sess_res.json()["id"]

    # Create two ideas manually
    first = client.post(
        f"/api/sessions/{session_id}/ideas",
        json={
            "title": "Mushroom Foam Inserts",
            "description": "Biodegradable protective trays molded from mycelium.",
            "category": "Materials",
            "tags": ["Biodegradable", "Packaging", "biodegradable"],
            "priority": 5,
        },
    )
    assert first.status_code == 201
    first_data = first.json()
    assert first_data["tags"] == ["biodegradable", "packaging"]
    assert first_data["status"] == "raw"
    assert first_data["priority"] == 5

    second = client.post(
        f"/api/sessions/{session_id}/ideas",
        json={
            "title": "Returnable Crate Loop",
            "description": "Deposit-backed collapsible B2B crates.",
            "category": "Logistics",
            "tags": ["b2b"],
            "priority": 3,
            "status": "actionable",
        },
    )
    assert second.status_code == 201

    # Invalid priority out of 1..5 range is rejected
    bad_prio = client.post(
        f"/api/sessions/{session_id}/ideas",
        json={"title": "Out of bounds", "priority": 9},
    )
    assert bad_prio.status_code == 422

    # List all ordered by priority desc
    listed = client.get(f"/api/sessions/{session_id}/ideas")
    assert listed.status_code == 200
    assert listed.json()["total"] == 2
    assert listed.json()["ideas"][0]["title"] == "Mushroom Foam Inserts"

    # Session reflects live idea_count
    sess_check = client.get(f"/api/sessions/{session_id}")
    assert sess_check.status_code == 200
    assert sess_check.json()["idea_count"] == 2

    # Filter by status, category, and search query
    by_status = client.get(f"/api/sessions/{session_id}/ideas?status=actionable")
    assert by_status.json()["total"] == 1
    assert by_status.json()["ideas"][0]["title"] == "Returnable Crate Loop"

    by_search = client.get(f"/api/sessions/{session_id}/ideas?q=mycelium")
    assert by_search.json()["total"] == 1

    # Update idea & explicitly clear priority to null
    patched = client.patch(
        f"/api/ideas/{first_data['id']}",
        json={"status": "refined", "priority": None, "tags": ["circular", "r&d"]},
    )
    assert patched.status_code == 200
    assert patched.json()["status"] == "refined"
    assert patched.json()["priority"] is None
    assert patched.json()["tags"] == ["circular", "r&d"]

    # Delete second idea
    deleted = client.delete(f"/api/ideas/{second.json()['id']}")
    assert deleted.status_code == 200
    assert client.get(f"/api/sessions/{session_id}/ideas").json()["total"] == 1


def test_idea_owner_isolation_blocks_other_users(client: TestClient) -> None:
    _register_and_login(client, "idea_owner@example.com")
    sess_id = client.post("/api/sessions", json={"title": "Private Session"}).json()["id"]
    idea_id = client.post(
        f"/api/sessions/{sess_id}/ideas",
        json={"title": "Secret Concept", "priority": 4},
    ).json()["id"]

    client.post("/api/auth/logout")
    _register_and_login(client, "idea_intruder@example.com")

    assert client.get(f"/api/sessions/{sess_id}/ideas").status_code == 404
    assert (
        client.post(f"/api/sessions/{sess_id}/ideas", json={"title": "Inject"}).status_code == 404
    )
    assert (
        client.patch(f"/api/ideas/{idea_id}", json={"status": "archived"}).status_code == 404
    )
    assert client.delete(f"/api/ideas/{idea_id}").status_code == 404


def test_heuristic_markdown_extraction() -> None:
    sample = (
        "Here are 3 strong angles:\n\n"
        "1. **Micro-Depot Locker** —Turn neighborhood bookstores into package drop hubs.\n"
        "2. **Zero-Tape Origamibox** : Self-locking recycled corrugated mailer.\n"
        "3. **What should we test first?** — Skip questions.\n"
    )
    ideas = parse_ideas_heuristic(sample, default_category="SCAMPER")
    assert len(ideas) == 2
    assert ideas[0]["title"] == "Micro-Depot Locker"
    assert "neighborhood bookstores" in (ideas[0]["description"] or "")
    assert ideas[0]["category"] == "SCAMPER"
    assert ideas[1]["title"] == "Zero-Tape Origamibox"


def test_extract_endpoint_uses_free_ai_blocks_paid_and_deduplicates(
    client: TestClient,
    db_session: Session,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _register_and_login(client, "extract_user@example.com")
    monkeypatch.setattr(settings, "OPENROUTER_API_KEY", "sk-or-test-key")

    sess_res = client.post("/api/sessions", json={"title": "Clean Mobility"})
    session_id = sess_res.json()["id"]

    msg = Message(
        session_id=uuid.UUID(session_id),
        role=MessageRole.ASSISTANT,
        content=(
            "1. **Solar Cargo Trike** — Pedal-assist local courier with solar awning.\n"
            "2. **Battery Swap Kiosk** — 30-second universal battery swap pods at cafes.\n"
        ),
        order_index=1,
    )
    db_session.add(msg)
    db_session.commit()
    db_session.refresh(msg)

    # Paid model is blocked before attempting AI extraction
    paid_res = client.post(
        f"/api/sessions/{session_id}/ideas/extract",
        json={"message_id": str(msg.id), "model": "openai/gpt-4o"},
    )
    assert paid_res.status_code == 400
    assert "blocked non-free model" in paid_res.json()["detail"].lower()

    async def fake_fetch(*, force_refresh: bool = False):
        return [
            FreeModelInfo(
                id="google/gemma-4-31b-it:free",
                name="Gemma 4 31B",
                tier="S",
                summary="Test",
            )
        ], True

    async def fake_complete_free_prompt(**_kwargs):
        payload = {
            "ideas": [
                {
                    "title": "Solar Cargo Trike",
                    "description": "Last-mile delivery trike charging onboard while parked.",
                    "category": "Hardware",
                    "tags": ["solar", "logistics"],
                    "priority": 5,
                },
                {
                    "title": "Battery Swap Kiosk",
                    "description": "Corner-store e-bike battery exchange lockers.",
                    "category": "Infrastructure",
                    "tags": ["mobility", "network"],
                    "priority": 4,
                },
            ]
        }
        return json.dumps(payload), "google/gemma-4-31b-it:free", False

    monkeypatch.setattr("app.services.ai_service.fetch_free_models", fake_fetch)
    monkeypatch.setattr(
        "app.services.idea_service.complete_free_prompt", fake_complete_free_prompt
    )

    extract_res = client.post(
        f"/api/sessions/{session_id}/ideas/extract",
        json={"message_id": str(msg.id)},
    )
    assert extract_res.status_code == 200
    body = extract_res.json()
    assert body["created_count"] == 2
    assert body["skipped_duplicates"] == 0
    assert body["method"] == "ai"
    assert body["model"] == "google/gemma-4-31b-it:free"

    # Re-running extraction deduplicates identical titles cleanly
    repeat_res = client.post(
        f"/api/sessions/{session_id}/ideas/extract",
        json={"message_id": str(msg.id)},
    )
    assert repeat_res.status_code == 200
    assert repeat_res.json()["created_count"] == 0
    assert repeat_res.json()["skipped_duplicates"] == 2

    # When API key is missing, extraction falls back cleanly to heuristic parser on explicit text
    monkeypatch.setattr(settings, "OPENROUTER_API_KEY", "")
    fallback_res = client.post(
        f"/api/sessions/{session_id}/ideas/extract",
        json={
            "text": "1. **Foldable Curb Ramp** — Portable ramp for courier carts.",
        },
    )
    assert fallback_res.status_code == 200
    assert fallback_res.json()["created_count"] == 1
    assert fallback_res.json()["method"] == "heuristic"
    assert fallback_res.json()["extracted"][0]["title"] == "Foldable Curb Ramp"
    _ = BrainstormSession
