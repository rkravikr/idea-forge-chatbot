"""Tests for Phase 7 brainstorming frameworks (SCAMPER, Six Hats, Idea Shower)."""

import json
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.config import settings
from app.models.session import BrainstormSession, FrameworkType, SessionStatus
from app.models.template import Template
from app.prompts.scamper import SCAMPER_STEPS, build_scamper_prompt_layer, get_scamper_step
from app.prompts.sixhats import SIX_HATS, build_sixhats_prompt_layer, get_thinking_hat
from app.schemas.model import FreeModelInfo
from app.services.brainstorm_service import build_brainstorm_plan


def _register_and_login(client: TestClient, email: str) -> None:
    res = client.post(
        "/api/auth/register",
        json={"name": "Framework Tester", "email": email, "password": "Password123!"},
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


def test_scamper_steps_and_prompt_builder() -> None:
    assert [step.key for step in SCAMPER_STEPS] == ["S", "C", "A", "M", "P", "E", "R"]
    assert get_scamper_step(None).key == "S"
    assert get_scamper_step("m").title == "Modify"
    assert get_scamper_step("Modify").key == "M"
    assert get_scamper_step(6).key == "E"
    assert get_scamper_step("6").title == "Eliminate"
    assert get_scamper_step("unknown").key == "S"

    layer = build_scamper_prompt_layer("R")
    assert "Current Step (7/7): R — Reverse" in layer
    assert "REVERSE / REARRANGE" in layer


def test_six_hats_definitions_and_routing() -> None:
    assert [hat.id for hat in SIX_HATS] == ["white", "red", "black", "yellow", "green", "blue"]
    assert get_thinking_hat(None).id == "white"
    assert get_thinking_hat("GREEN HAT").id == "green"
    assert get_thinking_hat("nonexistent").id == "white"

    black = get_thinking_hat("black")
    assert black.temperature == 0.5
    assert black.task_type == "challenge"

    green = get_thinking_hat("green")
    assert green.temperature == 0.95
    assert green.task_type == "brainstorm"

    layer = build_sixhats_prompt_layer("black")
    assert "Black Hat" in layer
    assert "BLACK HAT (Critical Caution)" in layer


def test_build_brainstorm_plan_layers_and_overrides() -> None:
    user_id = uuid4()
    scamper_session = BrainstormSession(
        user_id=user_id,
        title="Packaging Redesign",
        framework=FrameworkType.SCAMPER,
        status=SessionStatus.ACTIVE,
        model="auto",
        settings={"scamper_step": "A"},
    )
    scamper_plan = build_brainstorm_plan(session=scamper_session)
    assert scamper_plan.framework == FrameworkType.SCAMPER
    assert scamper_plan.framework_step == "A"
    assert scamper_plan.temperature == 0.8
    assert scamper_plan.task_type == "brainstorm"
    assert "Current Step (3/7): A — Adapt" in scamper_plan.system_prompt
    assert scamper_plan.metadata["framework"] == "scamper"

    hats_session = BrainstormSession(
        user_id=user_id,
        title="Pricing Audit",
        framework=FrameworkType.SIX_HATS,
        status=SessionStatus.ACTIVE,
        model="auto",
        settings={"hat": "black"},
    )
    hats_plan = build_brainstorm_plan(session=hats_session)
    assert hats_plan.framework == FrameworkType.SIX_HATS
    assert hats_plan.framework_step == "black"
    assert hats_plan.temperature == 0.5
    assert hats_plan.task_type == "challenge"
    assert "BLACK HAT" in hats_plan.system_prompt

    shower_session = BrainstormSession(
        user_id=user_id,
        title="Weekend Hack",
        framework=FrameworkType.FREEFORM,
        status=SessionStatus.ACTIVE,
        model="auto",
        settings={"mode": "shower"},
    )
    shower_plan = build_brainstorm_plan(session=shower_session)
    assert shower_plan.mode == "shower"
    assert shower_plan.temperature == 1.0
    assert "IDEA SHOWER" in shower_plan.system_prompt

    template = Template(
        id=uuid4(),
        name="Lean Pitch",
        description="Step-by-step pitch",
        category="startup",
        system_prompt="Keep ideas concise.",
        steps=[{"step": 1, "title": "Hook", "prompt": "Define the user hook."}],
        is_built_in=True,
    )
    template_session = BrainstormSession(
        user_id=user_id,
        title="Pitch Draft",
        framework=FrameworkType.TEMPLATE,
        template_id=template.id,
        status=SessionStatus.ACTIVE,
        model="auto",
        settings={"template_step": 1},
    )
    template_plan = build_brainstorm_plan(
        session=template_session,
        template=template,
        temperature_override=1.25,
    )
    assert template_plan.framework == FrameworkType.TEMPLATE
    assert template_plan.framework_step == 1
    assert template_plan.temperature == 1.25
    assert "Lean Pitch" in template_plan.system_prompt


def test_session_framework_creation_and_switching(client: TestClient) -> None:
    _register_and_login(client, "fw_switch@example.com")

    create_res = client.post(
        "/api/sessions",
        json={"title": "SCAMPER Test", "framework": "scamper"},
    )
    assert create_res.status_code == 201
    session_data = create_res.json()
    session_id = session_data["id"]
    assert session_data["framework"] == "scamper"
    assert session_data["settings"]["scamper_step"] == "S"

    patch_hats = client.patch(
        f"/api/sessions/{session_id}",
        json={"framework": "sixhats", "settings": {"hat": "black"}},
    )
    assert patch_hats.status_code == 200
    assert patch_hats.json()["framework"] == "sixhats"
    assert patch_hats.json()["settings"]["hat"] == "black"

    patch_shower = client.patch(
        f"/api/sessions/{session_id}",
        json={"framework": "freeform", "settings": {"mode": "shower"}},
    )
    assert patch_shower.status_code == 200
    assert patch_shower.json()["framework"] == "freeform"
    assert patch_shower.json()["settings"]["mode"] == "shower"

    # Switching from freeform+shower to scamper clears shower mode and seeds scamper_step.
    patch_back = client.patch(
        f"/api/sessions/{session_id}",
        json={"framework": "scamper"},
    )
    assert patch_back.status_code == 200
    assert patch_back.json()["framework"] == "scamper"
    assert "mode" not in patch_back.json()["settings"]
    assert patch_back.json()["settings"]["scamper_step"] == "S"


def test_chat_stream_applies_framework_prompt_routing_and_metadata(
    client: TestClient,
    db_session: Session,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _register_and_login(client, "fw_stream@example.com")
    monkeypatch.setattr(settings, "OPENROUTER_API_KEY", "sk-or-test-key")

    catalog = [
        FreeModelInfo(
            id="google/gemma-4-31b-it:free",
            name="Gemma 4 31B",
            tier="S",
            summary="Test",
        )
    ]

    async def fake_fetch(*, force_refresh: bool = False):
        return catalog, True

    captured_calls: list[dict] = []

    async def fake_stream_completion(
        *,
        messages,
        requested_model=None,
        task_type="general",
        temperature=0.8,
        **_kwargs,
    ):
        captured_calls.append(
            {
                "system_prompt": messages[0]["content"],
                "task_type": task_type,
                "temperature": temperature,
            }
        )
        yield {"type": "meta", "model": "google/gemma-4-31b-it:free", "fallback_used": False}
        yield {"type": "token", "content": "Structured framework response."}

    monkeypatch.setattr("app.routers.chat.fetch_free_models", fake_fetch)
    monkeypatch.setattr("app.routers.chat.stream_free_completion", fake_stream_completion)

    # 1. SCAMPER turn (step E)
    res_scamper = client.post(
        "/api/chat/stream",
        json={
            "framework": "scamper",
            "framework_step": "E",
            "message": "Rethink airport check-in",
        },
    )
    assert res_scamper.status_code == 200
    session_id = _parse_sse(res_scamper.text)[-1][1]["session_id"]
    assert "Current Step (6/7): E — Eliminate" in captured_calls[0]["system_prompt"]
    assert captured_calls[0]["task_type"] == "brainstorm"
    assert captured_calls[0]["temperature"] == 0.8

    # 2. Switch same session to Six Hats (Black Hat -> challenge, temperature 0.5)
    res_black = client.post(
        "/api/chat/stream",
        json={
            "session_id": session_id,
            "framework": "sixhats",
            "framework_step": "black",
            "message": "Stress test baggage drop",
        },
    )
    assert res_black.status_code == 200
    assert "BLACK HAT (Critical Caution)" in captured_calls[1]["system_prompt"]
    assert captured_calls[1]["task_type"] == "challenge"
    assert captured_calls[1]["temperature"] == 0.5

    # 3. Switch to Idea Shower mode -> freeform + mode="shower" + temperature 1.0
    res_shower = client.post(
        "/api/chat/stream",
        json={
            "session_id": session_id,
            "mode": "shower",
            "message": "Rapid airport waiting room ideas",
        },
    )
    assert res_shower.status_code == 200
    assert "IDEA SHOWER" in captured_calls[2]["system_prompt"]
    assert captured_calls[2]["temperature"] == 1.0

    # Verify session state and assistant metadata persisted
    session_res = client.get(f"/api/sessions/{session_id}")
    assert session_res.status_code == 200
    assert session_res.json()["framework"] == "freeform"
    assert session_res.json()["settings"]["mode"] == "shower"

    history_res = client.get(f"/api/sessions/{session_id}/messages")
    assert history_res.status_code == 200
    assistants = [
        m for m in history_res.json()["messages"] if m["role"] == "assistant"
    ]
    assert len(assistants) == 3
    assert assistants[0]["metadata"]["framework"] == "scamper"
    assert assistants[0]["metadata"]["framework_step"] == "E"
    assert assistants[1]["metadata"]["framework"] == "sixhats"
    assert assistants[1]["metadata"]["framework_step"] == "black"
    assert assistants[1]["metadata"]["temperature"] == 0.5
    assert assistants[2]["metadata"]["mode"] == "shower"
    assert assistants[2]["metadata"]["temperature"] == 1.0
    _ = db_session
