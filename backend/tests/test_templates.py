"""Tests for brainstorming templates API, custom template protection, and prompt injection."""

import json
import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.config import settings
from app.schemas.model import FreeModelInfo
from seed import BUILT_IN_TEMPLATES, seed_templates


def _register_and_login(client: TestClient, email: str) -> None:
    res = client.post(
        "/api/auth/register",
        json={"name": "Template Tester", "email": email, "password": "Password123!"},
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


def test_templates_require_authentication(client: TestClient) -> None:
    sample_id = uuid.uuid4()
    assert client.get("/api/templates").status_code == 401
    assert (
        client.post(
            "/api/templates",
            json={"name": "Custom", "system_prompt": "Prompt"},
        ).status_code
        == 401
    )
    assert client.delete(f"/api/templates/{sample_id}").status_code == 401


def test_list_seeded_templates_and_filter_by_category(
    client: TestClient,
    db_session: Session,
) -> None:
    seed_templates(db_session)
    _register_and_login(client, "tpl_list@example.com")

    all_res = client.get("/api/templates")
    assert all_res.status_code == 200
    all_payload = all_res.json()
    assert all_payload["total"] == len(BUILT_IN_TEMPLATES)
    assert all(t["is_built_in"] is True for t in all_payload["templates"])

    product_res = client.get("/api/templates", params={"category": "product"})
    assert product_res.status_code == 200
    product_names = {t["name"] for t in product_res.json()["templates"]}
    assert product_names == {"Product Ideas", "Feature Brainstorm"}


def test_create_custom_template_duplicate_guard_and_delete_protection(
    client: TestClient,
    db_session: Session,
) -> None:
    seed_templates(db_session)
    _register_and_login(client, "tpl_custom@example.com")

    created = client.post(
        "/api/templates",
        json={
            "name": "  SaaS   Pricing Lab  ",
            "description": "Explore pricing tiers and packaging.",
            "category": "pricing",
            "system_prompt": "Focus on value-metric alignment and expansion revenue.",
            "steps": [
                {"step": 1, "title": "Value Metric", "prompt": "Identify the primary value unit."}
            ],
        },
    )
    assert created.status_code == 201
    custom = created.json()
    assert custom["name"] == "SaaS Pricing Lab"
    assert custom["is_built_in"] is False

    # Case-insensitive duplicate name rejected
    dup = client.post(
        "/api/templates",
        json={"name": "saas pricing lab", "system_prompt": "Duplicate"},
    )
    assert dup.status_code == 409

    # Built-in template cannot be deleted
    all_templates = client.get("/api/templates").json()["templates"]
    built_in_id = next(t["id"] for t in all_templates if t["is_built_in"])
    forbidden_del = client.delete(f"/api/templates/{built_in_id}")
    assert forbidden_del.status_code == 403

    # Custom template can be deleted
    ok_del = client.delete(f"/api/templates/{custom['id']}")
    assert ok_del.status_code == 200
    assert client.delete(f"/api/templates/{custom['id']}").status_code == 404


def test_template_session_injects_template_prompt_layer_and_step(
    client: TestClient,
    db_session: Session,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    seed_templates(db_session)
    _register_and_login(client, "tpl_stream@example.com")
    monkeypatch.setattr(settings, "OPENROUTER_API_KEY", "sk-or-test-key")

    templates = client.get("/api/templates").json()["templates"]
    product_tpl = next(t for t in templates if t["name"] == "Product Ideas")

    session_res = client.post(
        "/api/sessions",
        json={"title": "Smart Garden Sensors", "template_id": product_tpl["id"]},
    )
    assert session_res.status_code == 201
    session_data = session_res.json()
    assert session_data["framework"] == "template"
    assert session_data["template_id"] == product_tpl["id"]
    assert session_data["settings"]["template_step"] == 1

    async def fake_fetch(*, force_refresh: bool = False):
        return [
            FreeModelInfo(
                id="google/gemma-4-31b-it:free",
                name="Gemma 4 31B",
                tier="S",
                summary="Test",
            )
        ], True

    captured_system_prompts: list[str] = []

    async def fake_stream_completion(*, messages, **_kwargs):
        captured_system_prompts.append(messages[0]["content"])
        yield {"type": "meta", "model": "google/gemma-4-31b-it:free", "fallback_used": False}
        yield {"type": "token", "content": "1. **Moisture Probe** — Smart soil alert."}

    monkeypatch.setattr("app.routers.chat.fetch_free_models", fake_fetch)
    monkeypatch.setattr("app.routers.chat.stream_free_completion", fake_stream_completion)

    stream_res = client.post(
        "/api/chat/stream",
        json={
            "session_id": session_data["id"],
            "template_step": 2,
            "message": "Run divergent concepts step",
        },
    )
    assert stream_res.status_code == 200
    assert _parse_sse(stream_res.text)[-1][0] == "done"

    assert len(captured_system_prompts) == 1
    sys_prompt = captured_system_prompts[0]
    assert "Active Brainstorming Template: Product Ideas" in sys_prompt
    assert product_tpl["system_prompt"] in sys_prompt
    assert "Step 2: Divergent Concepts [CURRENT STEP]" in sys_prompt

    history = client.get(f"/api/sessions/{session_data['id']}/messages").json()
    assert history["template_name"] == "Product Ideas"
    assert len(history["template_steps"]) == 3
    assert history["settings"]["template_step"] == 2


def test_chat_stream_with_direct_template_id_and_missing_template_404(
    client: TestClient,
    db_session: Session,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    seed_templates(db_session)
    _register_and_login(client, "tpl_direct@example.com")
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
        yield {"type": "token", "content": "Startup wedge idea."}

    monkeypatch.setattr("app.routers.chat.fetch_free_models", fake_fetch)
    monkeypatch.setattr("app.routers.chat.stream_free_completion", fake_stream_completion)

    missing_res = client.post(
        "/api/chat/stream",
        json={"message": "Hi", "template_id": str(uuid.uuid4())},
    )
    assert missing_res.status_code == 404

    startup_tpl = next(
        t for t in client.get("/api/templates").json()["templates"] if t["name"] == "Startup Ideas"
    )
    ok_res = client.post(
        "/api/chat/stream",
        json={"message": "Climate fintech startups", "template_id": startup_tpl["id"]},
    )
    assert ok_res.status_code == 200
    done_evt = _parse_sse(ok_res.text)[-1][1]
    session_detail = client.get(f"/api/sessions/{done_evt['session_id']}").json()
    assert session_detail["framework"] == "template"
    assert session_detail["template_id"] == startup_tpl["id"]
