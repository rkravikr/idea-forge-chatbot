"""Tests for strict free-only OpenRouter enforcement, pricing filters, and auto-fallback."""

from types import SimpleNamespace

import httpx
import pytest
from openai import APIStatusError

from app.schemas.model import FreeModelInfo
from app.services.ai_service import (
    FREE_ROUTER_MODEL,
    PaidModelBlockedError,
    build_free_candidate_chain,
    clear_model_cache,
    is_free_model_id,
    is_zero_pricing,
    parse_free_models_from_catalog,
    stream_free_completion,
)


@pytest.mark.parametrize(
    ("model_id", "expected"),
    [
        ("openrouter/free", True),
        ("google/gemma-4-31b-it:free", True),
        ("nvidia/nemotron-3-ultra-550b-a55b:free", True),
        ("openai/gpt-4o", False),
        ("anthropic/claude-3.5-sonnet", False),
        ("google/lyria-3-pro-preview", False),
        ("nvidia/nemotron-3-ultra-550b-a55b", False),
        ("openrouter/auto", False),
        ("", False),
    ],
)
def test_is_free_model_id_strictly_allows_only_free(model_id: str, expected: bool) -> None:
    assert is_free_model_id(model_id) is expected


@pytest.mark.parametrize(
    ("pricing", "expected"),
    [
        ({"prompt": "0", "completion": "0"}, True),
        ({"prompt": 0, "completion": 0, "request": "0"}, True),
        ({"prompt": "0.000001", "completion": "0"}, False),
        ({"prompt": "0", "completion": "0.0001"}, False),
        ({"prompt": "0", "completion": "0", "image": "0.01"}, False),
        ({"prompt": "0"}, False),
        ({}, False),
        (None, False),
    ],
)
def test_is_zero_pricing_rejects_any_non_zero_or_missing_price(
    pricing: dict[str, object] | None,
    expected: bool,
) -> None:
    assert is_zero_pricing(pricing) is expected


def test_parse_free_models_filters_paid_non_zero_and_non_text_models() -> None:
    raw = [
        {
            "id": "openai/gpt-4o",
            "name": "GPT-4o",
            "pricing": {"prompt": "0.0000025", "completion": "0.00001"},
            "architecture": {"output_modalities": ["text"]},
            "context_length": 128000,
        },
        {
            "id": "bad/paid-image:free",
            "name": "Sneaky Non-Zero Free",
            "pricing": {"prompt": "0", "completion": "0", "image": "0.02"},
            "architecture": {"output_modalities": ["text"]},
            "context_length": 32000,
        },
        {
            "id": "google/lyria-3-pro-preview",
            "name": "Lyria Audio",
            "pricing": {"prompt": "0", "completion": "0"},
            "architecture": {"output_modalities": ["audio"]},
            "context_length": 100000,
        },
        {
            "id": "google/gemma-4-31b-it:free",
            "name": "Google: Gemma 4 31B (free)",
            "pricing": {"prompt": "0", "completion": "0"},
            "architecture": {"output_modalities": ["text"]},
            "context_length": 262144,
        },
        {
            "id": FREE_ROUTER_MODEL,
            "name": "Free Models Router",
            "pricing": {"prompt": "0", "completion": "0"},
            "architecture": {"output_modalities": ["text"]},
            "context_length": 200000,
        },
    ]

    parsed = parse_free_models_from_catalog(raw)
    assert [m.id for m in parsed] == [
        "google/gemma-4-31b-it:free",
        FREE_ROUTER_MODEL,
    ]
    assert all(m.is_free_verified for m in parsed)


def test_build_free_candidate_chain_blocks_paid_and_unverified_models() -> None:
    catalog = [
        FreeModelInfo(
            id="nvidia/nemotron-3-ultra-550b-a55b:free",
            name="Nemotron 3 Ultra",
            tier="S",
            summary="Test",
        ),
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

    auto_chain = build_free_candidate_chain("auto", catalog)
    assert auto_chain[0] == "nvidia/nemotron-3-ultra-550b-a55b:free"
    assert auto_chain[-1] == FREE_ROUTER_MODEL
    assert all(is_free_model_id(mid) for mid in auto_chain)

    with pytest.raises(PaidModelBlockedError):
        build_free_candidate_chain("openai/gpt-4o", catalog)

    with pytest.raises(PaidModelBlockedError):
        build_free_candidate_chain("anthropic/claude-3-5-sonnet", catalog)

    with pytest.raises(PaidModelBlockedError):
        build_free_candidate_chain("unverified/model:free", catalog)


@pytest.mark.anyio
async def test_stream_free_completion_auto_falls_back_only_between_free_models(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    clear_model_cache()
    catalog = [
        FreeModelInfo(
            id="nvidia/nemotron-3-ultra-550b-a55b:free",
            name="Nemotron 3 Ultra",
            tier="S",
            summary="Test",
        ),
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

    monkeypatch.setattr("app.services.ai_service.fetch_free_models", fake_fetch)

    called_models: list[str] = []

    async def fake_stream():
        yield SimpleNamespace(choices=[SimpleNamespace(delta=SimpleNamespace(content="Hello "))])
        yield SimpleNamespace(choices=[SimpleNamespace(delta=SimpleNamespace(content="world!"))])

    class FakeCompletions:
        async def create(self, **kwargs):
            model = kwargs["model"]
            called_models.append(model)
            if len(called_models) == 1:
                req = httpx.Request("POST", "https://openrouter.ai/api/v1/chat/completions")
                resp = httpx.Response(429, request=req)
                raise APIStatusError("Rate limited", response=resp, body=None)
            return fake_stream()

    fake_client = SimpleNamespace(chat=SimpleNamespace(completions=FakeCompletions()))

    events = []
    async for evt in stream_free_completion(
        messages=[{"role": "user", "content": "Brainstorm ideas"}],
        requested_model="auto",
        client=fake_client,  # type: ignore[arg-type]
    ):
        events.append(evt)

    assert len(called_models) == 2
    assert all(is_free_model_id(mid) for mid in called_models)
    assert events[0] == {
        "type": "meta",
        "model": "google/gemma-4-31b-it:free",
        "fallback_used": True,
    }
    assert "".join(e["content"] for e in events if e["type"] == "token") == "Hello world!"
