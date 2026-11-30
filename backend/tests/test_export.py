"""Tests for Phase 11 session export endpoints (Markdown, JSON, PDF)."""

import uuid

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.message import Message, MessageRole


def _register_and_login(client: TestClient, email: str) -> None:
    res = client.post(
        "/api/auth/register",
        json={"name": "Export Tester", "email": email, "password": "Password123!"},
    )
    assert res.status_code == 201


def test_export_endpoints_require_auth_and_enforce_owner_isolation(
    client: TestClient,
) -> None:
    fake_id = str(uuid.uuid4())
    for fmt in ("markdown", "json", "pdf"):
        assert client.get(f"/api/export/{fake_id}/{fmt}").status_code == 401

    _register_and_login(client, "exp_owner@example.com")
    sess_id = client.post("/api/sessions", json={"title": "Private Blueprint"}).json()["id"]

    client.post("/api/auth/logout")
    _register_and_login(client, "exp_intruder@example.com")
    for fmt in ("markdown", "json", "pdf"):
        assert client.get(f"/api/export/{sess_id}/{fmt}").status_code == 404


def test_export_markdown_json_and_pdf_with_unicode_and_lineage(
    client: TestClient,
    db_session: Session,
) -> None:
    _register_and_login(client, "exp_ok@example.com")
    sess = client.post(
        "/api/sessions",
        json={"title": "Next-Gen Café Mobility 🚀", "framework": "scamper"},
    ).json()
    sess_id = sess["id"]

    parent = client.post(
        f"/api/sessions/{sess_id}/ideas",
        json={
            "title": "Autonomous Cup Bot — Alpha",
            "description": "Deliver zero-waste tumblers → smart campus hubs ★.",
            "category": "Hardware",
            "tags": ["robotics", "campus"],
            "priority": 4,
            "status": "raw",
        },
    ).json()

    client.post(
        f"/api/sessions/{sess_id}/ideas",
        json={
            "title": "Dorm Return Chute",
            "description": "High-throughput vertical drop chute inside dorm lobbies.",
            "category": "Logistics",
            "tags": ["expand", "mvp"],
            "priority": 5,
            "status": "actionable",
            "parent_idea_id": parent["id"],
        },
    )

    client.post(
        f"/api/sessions/{sess_id}/ideas",
        json={
            "title": "Archived Concept",
            "description": "Excluded unless include_archived=true.",
            "status": "archived",
        },
    )

    # Seed chat transcript rows with emojis / punctuation
    msg1 = Message(
        session_id=uuid.UUID(sess_id),
        role=MessageRole.USER,
        content="Let’s design a cup delivery bot — quick pilot ideas?",
        order_index=1,
    )
    msg2 = Message(
        session_id=uuid.UUID(sess_id),
        role=MessageRole.ASSISTANT,
        content="1. **Dorm Return Chute** → Fast dorm dropoff 🚀",
        extra_metadata={"model": "nvidia/nemotron-3.5-lightning:free"},
        order_index=2,
    )
    db_session.add_all([msg1, msg2])
    db_session.commit()

    # 1. Markdown export (default excludes archived, includes transcript)
    md_res = client.get(f"/api/export/{sess_id}/markdown")
    assert md_res.status_code == 200
    assert md_res.headers["content-type"].startswith("text/markdown")
    assert ".md" in md_res.headers["content-disposition"]
    md_text = md_res.text
    assert "# Next-Gen Café Mobility 🚀" in md_text
    assert "Dorm Return Chute" in md_text
    assert "**Derived from:** Autonomous Cup Bot" in md_text
    assert "## Brainstorming Transcript" in md_text
    assert "Archived Concept" not in md_text

    # 2. JSON export with include_archived=true and include_transcript=false
    json_res = client.get(
        f"/api/export/{sess_id}/json?include_archived=true&include_transcript=false"
    )
    assert json_res.status_code == 200
    assert json_res.headers["content-type"].startswith("application/json")
    assert ".json" in json_res.headers["content-disposition"]
    payload = json_res.json()
    assert payload["summary"]["total_ideas"] == 3
    assert payload["summary"]["status_counts"]["actionable"] == 1
    assert payload["summary"]["status_counts"]["archived"] == 1
    assert "messages" not in payload

    # 3. PDF export produces valid non-empty %PDF- binary even with emojis/unicode
    pdf_res = client.get(f"/api/export/{sess_id}/pdf?include_archived=true")
    assert pdf_res.status_code == 200
    assert pdf_res.headers["content-type"].startswith("application/pdf")
    assert ".pdf" in pdf_res.headers["content-disposition"]
    assert pdf_res.content.startswith(b"%PDF-")
    assert len(pdf_res.content) > 1000
