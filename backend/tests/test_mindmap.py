"""Tests for Phase 10 mind map generation, lineage tree layout, and AI clustering."""

import json
import uuid

import pytest
from fastapi.testclient import TestClient

from app.config import settings


def _register_and_login(client: TestClient, email: str) -> None:
    res = client.post(
        "/api/auth/register",
        json={"name": "MindMap Tester", "email": email, "password": "Password123!"},
    )
    assert res.status_code == 201


def test_mindmap_requires_auth_and_isolates_owner(client: TestClient) -> None:
    fake_id = str(uuid.uuid4())
    assert client.get(f"/api/sessions/{fake_id}/mindmap").status_code == 401
    assert client.post(f"/api/sessions/{fake_id}/mindmap/ai", json={}).status_code == 401

    _register_and_login(client, "mm_owner@example.com")
    sess_id = client.post("/api/sessions", json={"title": "Private Graph"}).json()["id"]

    client.post("/api/auth/logout")
    _register_and_login(client, "mm_intruder@example.com")
    assert client.get(f"/api/sessions/{sess_id}/mindmap").status_code == 404
    assert client.post(f"/api/sessions/{sess_id}/mindmap/ai", json={}).status_code == 404


def test_mindmap_tree_layout_parent_child_lineage_and_archive_filter(
    client: TestClient,
) -> None:
    _register_and_login(client, "mm_tree@example.com")
    sess_id = client.post("/api/sessions", json={"title": "Sustainable Fashion"}).json()["id"]

    # Empty session still yields central topic node
    empty_map = client.get(f"/api/sessions/{sess_id}/mindmap").json()
    assert empty_map["topic"] == "Sustainable Fashion"
    assert empty_map["total_ideas"] == 0
    assert len(empty_map["nodes"]) == 1
    assert empty_map["nodes"][0]["type"] == "topicNode"

    # Seed root ideas + refined child + archived idea
    root_a = client.post(
        f"/api/sessions/{sess_id}/ideas",
        json={"title": "Mushroom Leather", "category": "Materials", "priority": 5},
    ).json()
    client.post(
        f"/api/sessions/{sess_id}/ideas",
        json={"title": "Subscription Wardrobe", "category": "Business Model", "priority": 4},
    )
    child_a = client.post(
        f"/api/sessions/{sess_id}/ideas",
        json={
            "title": "Waterproof Mycelium Coat",
            "category": "Materials",
            "parent_idea_id": root_a["id"],
            "status": "refined",
            "priority": 5,
        },
    ).json()
    client.post(
        f"/api/sessions/{sess_id}/ideas",
        json={"title": "Old Idea", "category": "Legacy", "status": "archived"},
    )

    graph = client.get(f"/api/sessions/{sess_id}/mindmap").json()
    assert graph["total_ideas"] == 3
    assert graph["method"] == "structured"
    assert len(graph["branches"]) == 2

    node_by_id = {node["id"]: node for node in graph["nodes"]}
    root_node_id = f"idea-{root_a['id']}"
    child_node_id = f"idea-{child_a['id']}"
    assert root_node_id in node_by_id
    assert child_node_id in node_by_id
    # Child node sits strictly deeper horizontally than its parent idea
    assert node_by_id[child_node_id]["position"]["x"] > node_by_id[root_node_id]["position"]["x"]

    refinement_edges = [e for e in graph["edges"] if e["kind"] == "idea-refinement"]
    assert len(refinement_edges) == 1
    assert refinement_edges[0]["source"] == root_node_id
    assert refinement_edges[0]["target"] == child_node_id

    # Including archived ideas adds the 4th card and Legacy branch
    with_archived = client.get(f"/api/sessions/{sess_id}/mindmap?include_archived=true").json()
    assert with_archived["total_ideas"] == 4
    assert len(with_archived["branches"]) == 3


def test_ai_mindmap_clustering_enforces_free_models_and_updates_categories(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _register_and_login(client, "mm_ai@example.com")
    sess_id = client.post("/api/sessions", json={"title": "EdTech Studio"}).json()["id"]

    idea1 = client.post(
        f"/api/sessions/{sess_id}/ideas",
        json={"title": "Peer Flashcard Duel", "description": "Timed quiz duels"},
    ).json()
    idea2 = client.post(
        f"/api/sessions/{sess_id}/ideas",
        json={"title": "School District Licenses", "description": "Annual seat tier"},
    ).json()

    # Paid model blocked
    paid_res = client.post(
        f"/api/sessions/{sess_id}/mindmap/ai",
        json={"model": "openai/gpt-4o"},
    )
    assert paid_res.status_code == 400
    assert "blocked non-free model" in paid_res.json()["detail"].lower()

    # Missing key -> 503
    monkeypatch.setattr(settings, "OPENROUTER_API_KEY", "")
    no_key = client.post(f"/api/sessions/{sess_id}/mindmap/ai", json={})
    assert no_key.status_code == 503

    monkeypatch.setattr(settings, "OPENROUTER_API_KEY", "sk-or-test-key")

    async def fake_complete_free_prompt(**_kwargs):
        payload = {
            "topic": "Interactive Learning Platform",
            "branches": [
                {"label": "Engagement", "idea_ids": [idea1["id"]]},
                {"label": "Monetization", "idea_ids": [idea2["id"]]},
            ],
        }
        return json.dumps(payload), "google/gemma-4-31b-it:free", False

    monkeypatch.setattr(
        "app.services.mindmap_service.complete_free_prompt",
        fake_complete_free_prompt,
    )

    ai_res = client.post(f"/api/sessions/{sess_id}/mindmap/ai", json={"model": "auto"})
    assert ai_res.status_code == 200
    body = ai_res.json()
    assert body["method"] == "ai"
    assert body["model"] == "google/gemma-4-31b-it:free"
    assert body["topic"] == "Interactive Learning Platform"
    assert sorted(b["label"] for b in body["branches"]) == ["Engagement", "Monetization"]

    # Subsequent GET /mindmap reflects persisted semantic branch categories
    refreshed = client.get(f"/api/sessions/{sess_id}/mindmap").json()
    assert sorted(b["label"] for b in refreshed["branches"]) == ["Engagement", "Monetization"]
