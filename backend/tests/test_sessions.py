"""Tests for brainstorming session CRUD, filtering, counts, paid-model blocking, and isolation."""

import uuid

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.idea import Idea
from app.models.message import Message, MessageRole
from app.models.session import FrameworkType


def _register_and_login(client: TestClient, email: str) -> None:
    res = client.post(
        "/api/auth/register",
        json={"name": "Session Tester", "email": email, "password": "Password123!"},
    )
    assert res.status_code == 201


def test_sessions_endpoints_require_authentication(client: TestClient) -> None:
    sample_id = uuid.uuid4()
    assert client.get("/api/sessions").status_code == 401
    assert client.post("/api/sessions", json={"title": "Test"}).status_code == 401
    assert client.get(f"/api/sessions/{sample_id}").status_code == 401
    assert client.patch(f"/api/sessions/{sample_id}", json={"title": "X"}).status_code == 401
    assert client.delete(f"/api/sessions/{sample_id}").status_code == 401


def test_session_crud_lifecycle_counts_filters_and_cascade(
    client: TestClient,
    db_session: Session,
) -> None:
    _register_and_login(client, "crud@example.com")

    create_a = client.post(
        "/api/sessions",
        json={
            "title": "  Solar Microgrid  ",
            "framework": FrameworkType.FREEFORM.value,
            "model": "auto",
        },
    )
    assert create_a.status_code == 201
    session_a = create_a.json()
    assert session_a["title"] == "Solar Microgrid"
    assert session_a["status"] == "active"
    assert session_a["message_count"] == 0
    assert session_a["idea_count"] == 0

    create_b = client.post(
        "/api/sessions",
        json={"title": "Developer CLI Ideas", "model": "google/gemma-4-31b-it:free"},
    )
    assert create_b.status_code == 201
    session_b = create_b.json()

    # Add message & idea directly to verify aggregate counts and cascade delete
    session_a_uuid = uuid.UUID(session_a["id"])
    db_session.add(
        Message(
            session_id=session_a_uuid,
            role=MessageRole.USER,
            content="Hello",
            extra_metadata={},
            order_index=1,
        )
    )
    db_session.add(
        Idea(
            session_id=session_a_uuid,
            title="Battery Mesh",
            tags=["energy"],
        )
    )
    db_session.commit()

    detail_a = client.get(f"/api/sessions/{session_a['id']}")
    assert detail_a.status_code == 200
    assert detail_a.json()["message_count"] == 1
    assert detail_a.json()["idea_count"] == 1

    # Rename & archive session A
    patched = client.patch(
        f"/api/sessions/{session_a['id']}",
        json={"title": "  Renamed   Energy  ", "status": "archived"},
    )
    assert patched.status_code == 200
    assert patched.json()["title"] == "Renamed Energy"
    assert patched.json()["status"] == "archived"

    active_list = client.get("/api/sessions", params={"status": "active"}).json()
    assert active_list["total"] == 1
    assert active_list["sessions"][0]["id"] == session_b["id"]

    archived_list = client.get("/api/sessions", params={"status": "archived"}).json()
    assert archived_list["total"] == 1
    assert archived_list["sessions"][0]["id"] == session_a["id"]

    search_list = client.get("/api/sessions", params={"q": "energy"}).json()
    assert search_list["total"] == 1
    assert search_list["sessions"][0]["id"] == session_a["id"]

    # Delete session A and ensure cascade removes child messages and ideas
    deleted = client.delete(f"/api/sessions/{session_a['id']}")
    assert deleted.status_code == 200
    assert deleted.json()["detail"] == "Session deleted"
    assert client.get(f"/api/sessions/{session_a['id']}").status_code == 404
    assert (
        db_session.scalars(select(Message).where(Message.session_id == session_a_uuid)).all()
        == []
    )
    assert (
        db_session.scalars(select(Idea).where(Idea.session_id == session_a_uuid)).all() == []
    )


def test_session_rejects_paid_models_invalid_titles_and_missing_template(
    client: TestClient,
) -> None:
    _register_and_login(client, "guard@example.com")

    paid_create = client.post(
        "/api/sessions",
        json={"title": "Paid Attempt", "model": "openai/gpt-4o"},
    )
    assert paid_create.status_code == 400
    assert "blocked non-free model" in paid_create.json()["detail"].lower()

    blank_title = client.post("/api/sessions", json={"title": "   "})
    assert blank_title.status_code == 422

    missing_tpl = client.post(
        "/api/sessions",
        json={"title": "Template Missing", "template_id": str(uuid.uuid4())},
    )
    assert missing_tpl.status_code == 404

    valid = client.post("/api/sessions", json={"title": "Valid Session"})
    assert valid.status_code == 201
    sid = valid.json()["id"]

    paid_patch = client.patch(
        f"/api/sessions/{sid}",
        json={"model": "anthropic/claude-3.5-sonnet"},
    )
    assert paid_patch.status_code == 400

    blank_patch = client.patch(f"/api/sessions/{sid}", json={"title": "   "})
    assert blank_patch.status_code == 422


def test_sessions_enforce_owner_isolation(client: TestClient) -> None:
    _register_and_login(client, "owner_s5@example.com")
    created = client.post("/api/sessions", json={"title": "Private Session"}).json()
    sid = created["id"]

    client.post("/api/auth/logout")
    _register_and_login(client, "other_s5@example.com")

    other_list = client.get("/api/sessions").json()
    assert other_list["total"] == 0
    assert client.get(f"/api/sessions/{sid}").status_code == 404
    assert client.patch(f"/api/sessions/{sid}", json={"title": "Hijacked"}).status_code == 404
    assert client.delete(f"/api/sessions/{sid}").status_code == 404


def test_session_pinning_orders_pinned_first_and_preserves_settings(client: TestClient) -> None:
    _register_and_login(client, "pin_tester@example.com")

    first = client.post(
        "/api/sessions",
        json={"title": "Older SCAMPER Chat", "framework": "scamper"},
    ).json()
    second = client.post(
        "/api/sessions",
        json={"title": "Newer Freeform Chat", "framework": "freeform"},
    ).json()

    # Pin the older session and confirm existing framework settings stay intact.
    pin_res = client.patch(
        f"/api/sessions/{first['id']}",
        json={"settings": {"pinned": True}},
    )
    assert pin_res.status_code == 200
    pin_payload = pin_res.json()
    assert pin_payload["settings"]["pinned"] is True
    assert pin_payload["settings"]["scamper_step"] == "S"

    ordered = client.get("/api/sessions").json()["sessions"]
    assert [s["id"] for s in ordered] == [first["id"], second["id"]]

    # Unpin and confirm updating status/unpin clears pinned cleanly.
    unpin_res = client.patch(
        f"/api/sessions/{first['id']}",
        json={"settings": {"pinned": False}},
    )
    assert unpin_res.status_code == 200
    assert unpin_res.json()["settings"]["pinned"] is False
