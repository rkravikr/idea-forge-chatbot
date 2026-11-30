"""Tests for Phase 9 AI idea refinement actions (Expand, Combine, Challenge, Reframe)."""

import uuid

import pytest
from fastapi.testclient import TestClient

from app.config import settings


def _register_and_login(client: TestClient, email: str) -> None:
    res = client.post(
        "/api/auth/register",
        json={"name": "Refine Tester", "email": email, "password": "Password123!"},
    )
    assert res.status_code == 201


def _create_session_and_ideas(client: TestClient) -> tuple[str, list[dict]]:
    sess_id = client.post("/api/sessions", json={"title": "Urban Mobility"}).json()["id"]
    first = client.post(
        f"/api/sessions/{sess_id}/ideas",
        json={
            "title": "Solar Cargo Trike",
            "description": "Local delivery trike charged by foldable rooftop panels.",
            "category": "Hardware",
            "tags": ["solar", "delivery"],
            "priority": 4,
        },
    ).json()
    second = client.post(
        f"/api/sessions/{sess_id}/ideas",
        json={
            "title": "Night Locker Pods",
            "description": "Self-service drop boxes mounted beside transit exits.",
            "category": "Logistics",
            "tags": ["transit", "storage"],
            "priority": 3,
        },
    ).json()
    return sess_id, [first, second]


def test_refine_requires_authentication(client: TestClient) -> None:
    res = client.post(
        "/api/chat/refine",
        json={"action": "expand", "idea_ids": [str(uuid.uuid4())]},
    )
    assert res.status_code == 401


def test_refine_validation_guards_paid_model_key_combine_cross_session_and_owner(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _register_and_login(client, "refine_guard@example.com")
    sess_id, ideas = _create_session_and_ideas(client)
    other_sess_id = client.post("/api/sessions", json={"title": "Separate Project"}).json()["id"]
    other_idea = client.post(
        f"/api/sessions/{other_sess_id}/ideas",
        json={"title": "Floating Studio"},
    ).json()

    # Paid model blocked
    paid = client.post(
        "/api/chat/refine",
        json={
            "action": "expand",
            "idea_ids": [ideas[0]["id"]],
            "model": "openai/gpt-4o",
        },
    )
    assert paid.status_code == 400
    assert "blocked non-free model" in paid.json()["detail"].lower()

    # Combine requires >= 2 distinct ideas
    single_combine = client.post(
        "/api/chat/refine",
        json={"action": "combine", "idea_ids": [ideas[0]["id"], ideas[0]["id"]]},
    )
    assert single_combine.status_code == 400

    # Cross-session mix rejected
    cross_session = client.post(
        "/api/chat/refine",
        json={"action": "combine", "idea_ids": [ideas[0]["id"], other_idea["id"]]},
    )
    assert cross_session.status_code == 400

    # Missing OpenRouter key -> 503
    monkeypatch.setattr(settings, "OPENROUTER_API_KEY", "")
    no_key = client.post(
        "/api/chat/refine",
        json={"action": "expand", "idea_ids": [ideas[0]["id"]]},
    )
    assert no_key.status_code == 503

    # Cross-user owner isolation -> 404
    client.post("/api/auth/logout")
    _register_and_login(client, "refine_intruder@example.com")
    intruder = client.post(
        "/api/chat/refine",
        json={"action": "challenge", "idea_ids": [ideas[0]["id"]]},
    )
    assert intruder.status_code == 404
    _ = sess_id


def test_refine_actions_create_child_cards_route_challenge_and_persist_messages(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _register_and_login(client, "refine_ok@example.com")
    monkeypatch.setattr(settings, "OPENROUTER_API_KEY", "sk-or-test-key")
    sess_id, ideas = _create_session_and_ideas(client)

    captured: list[dict] = []

    async def fake_complete_free_prompt(
        *,
        messages,
        requested_model=None,
        task_type="general",
        temperature=0.25,
        **_kwargs,
    ):
        captured.append(
            {
                "messages": messages,
                "requested_model": requested_model,
                "task_type": task_type,
                "temperature": temperature,
            }
        )
        if task_type == "challenge":
            return (
                "### Key Risks\n- Battery degradation in peak heat.\n- Curb permits vary.\n\n"
                "```json\n"
                '{"title": "Thermal-Shielded Cargo Trike", '
                '"description": "Insulated swappable packs + city micro-hub permits.", '
                '"category": "Hardware", "tags": ["risk-mitigated", "permits"], "priority": 5}\n'
                "```",
                "nvidia/nemotron-3-ultra-550b-a55b:free",
                False,
            )

        if "COMBINE" in messages[1]["content"]:
            # Test graceful fallback card creation when AI omits fenced JSON
            return (
                "### Hybrid Synergy\nCoupling solar courier trikes with transit lockers "
                "cuts last-mile idle parking time by 40%.",
                "google/gemma-4-31b-it:free",
                False,
            )

        return (
            "### Deep-Dive Execution\nLaunch a 10-rider bakery & pharmacy pilot.\n\n"
            "```json\n"
            '{"title": "Bakery Solar Courier Pilot", '
            '"description": "10-trike dawn delivery fleet with modular thermal crates.", '
            '"category": "Operations", "tags": ["pilot", "mvp"], "priority": 5}\n'
            "```",
            "google/gemma-4-31b-it:free",
            False,
        )

    monkeypatch.setattr("app.services.idea_service.complete_free_prompt", fake_complete_free_prompt)

    # 1. Expand creates child linked to parent idea[0] & strips fenced JSON from analysis
    exp_res = client.post(
        "/api/chat/refine",
        json={
            "action": "expand",
            "idea_ids": [ideas[0]["id"]],
            "instructions": "Focus on morning food delivery",
        },
    )
    assert exp_res.status_code == 200
    exp_data = exp_res.json()
    assert exp_data["action"] == "expand"
    assert "```json" not in exp_data["analysis"]
    assert "10-rider bakery" in exp_data["analysis"]
    assert exp_data["refined_idea"]["parent_idea_id"] == ideas[0]["id"]
    assert exp_data["refined_idea"]["status"] == "refined"
    assert exp_data["refined_idea"]["title"] == "Bakery Solar Courier Pilot"
    assert "expand" in exp_data["refined_idea"]["tags"]
    assert captured[0]["temperature"] == 0.65
    assert captured[0]["task_type"] == "brainstorm"

    # 2. Challenge routes to analytical challenge task_type & temp 0.45
    chal_res = client.post(
        "/api/chat/refine",
        json={"action": "challenge", "idea_ids": [ideas[0]["id"]]},
    )
    assert chal_res.status_code == 200
    chal_data = chal_res.json()
    assert chal_data["refined_idea"]["title"] == "Thermal-Shielded Cargo Trike"
    assert captured[1]["temperature"] == 0.45
    assert captured[1]["task_type"] == "challenge"

    # 3. Combine merges 2 ideas and gracefully builds fallback child card when JSON absent
    comb_res = client.post(
        "/api/chat/refine",
        json={"action": "combine", "idea_ids": [ideas[0]["id"], ideas[1]["id"]]},
    )
    assert comb_res.status_code == 200
    comb_data = comb_res.json()
    assert comb_data["parent_idea_ids"] == [ideas[0]["id"], ideas[1]["id"]]
    assert comb_data["refined_idea"]["parent_idea_id"] == ideas[0]["id"]
    assert "Hybrid:" in comb_data["refined_idea"]["title"]
    assert "combine" in comb_data["refined_idea"]["tags"]
    assert captured[2]["temperature"] == 0.8

    # 4. Reframe with create_child_card=False returns analysis without creating child
    ref_res = client.post(
        "/api/chat/refine",
        json={
            "action": "reframe",
            "idea_ids": [ideas[1]["id"]],
            "create_child_card": False,
        },
    )
    assert ref_res.status_code == 200
    assert ref_res.json()["refined_idea"] is None
    assert captured[3]["temperature"] == 0.85

    # Messages persisted in chat history (4 refinement turns = 8 messages)
    history = client.get(f"/api/sessions/{sess_id}/messages").json()["messages"]
    assert len(history) == 8
    assert history[1]["metadata"]["refinement_action"] == "expand"
    assert history[3]["metadata"]["refinement_action"] == "challenge"
