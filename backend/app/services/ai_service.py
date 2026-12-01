"""Strict free-only OpenRouter AI client, model catalog, and streaming orchestration."""

import time
from collections.abc import AsyncIterator
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
from typing import Any

import httpx
from openai import APIStatusError, AsyncOpenAI, OpenAIError

from app.config import settings
from app.schemas.model import FreeModelInfo, OpenRouterStatusResponse

FREE_ROUTER_MODEL = "openrouter/free"

# Ranked preference metadata for currently strongest OpenRouter free chat models.
# Any newly added free models on OpenRouter still pass live $0/$0 + :free checks
# and appear under tier "B" automatically.
RANKED_MODEL_METADATA: dict[str, tuple[str, str]] = {
    "nvidia/nemotron-3-ultra-550b-a55b:free": (
        "S",
        "Flagship 550B reasoning & deep creative synthesis (1M context)",
    ),
    "google/gemma-4-31b-it:free": (
        "S",
        "Google Gemma 4 31B — fast, articulate ideation & templates",
    ),
    "nvidia/nemotron-3.5-super-vl:free": (
        "A",
        "High-capacity general brainstorming & structured outputs (1M context)",
    ),
    "google/gemma-4-26b-a4b-it:free": (
        "A",
        "MoE Gemma 4 26B — crisp, low-latency brainstorming",
    ),
    "nvidia/nemotron-3.5-lightning:free": (
        "A",
        "Fast long-context ideation and iterative chat (1M context)",
    ),
    "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free": (
        "A",
        "Compact reasoning specialist for analytical challenges",
    ),
    "baidu/ernie-5.5-flash-preview:free": (
        "B",
        "Fast preview model with 1M context window",
    ),
    "recursive/flint-v1.0:free": (
        "B",
        "Structured creative writing & ideation model",
    ),
    "particle-ai/particle-1:free": (
        "B",
        "Long-context general free model",
    ),
    "liquid/lfm-3-1.7b:free": (
        "B",
        "Ultra-lightweight fallback free model",
    ),
    FREE_ROUTER_MODEL: (
        "Auto",
        "OpenRouter managed free-only router fallback",
    ),
}

# Safe offline/fallback list containing ONLY verified :free / openrouter/free entries
FALLBACK_FREE_CATALOG: list[FreeModelInfo] = [
    FreeModelInfo(
        id="nvidia/nemotron-3-ultra-550b-a55b:free",
        name="NVIDIA: Nemotron 3 Ultra (free)",
        tier="S",
        context_length=1000000,
        summary=RANKED_MODEL_METADATA["nvidia/nemotron-3-ultra-550b-a55b:free"][1],
    ),
    FreeModelInfo(
        id="google/gemma-4-31b-it:free",
        name="Google: Gemma 4 31B (free)",
        tier="S",
        context_length=262144,
        summary=RANKED_MODEL_METADATA["google/gemma-4-31b-it:free"][1],
    ),
    FreeModelInfo(
        id="nvidia/nemotron-3.5-super-vl:free",
        name="NVIDIA: Nemotron 3.5 Super VL (free)",
        tier="A",
        context_length=1000000,
        summary=RANKED_MODEL_METADATA["nvidia/nemotron-3.5-super-vl:free"][1],
    ),
    FreeModelInfo(
        id="google/gemma-4-26b-a4b-it:free",
        name="Google: Gemma 4 26B A4B (free)",
        tier="A",
        context_length=262144,
        summary=RANKED_MODEL_METADATA["google/gemma-4-26b-a4b-it:free"][1],
    ),
    FreeModelInfo(
        id="nvidia/nemotron-3.5-lightning:free",
        name="NVIDIA: Nemotron 3.5 Lightning (free)",
        tier="A",
        context_length=1000000,
        summary=RANKED_MODEL_METADATA["nvidia/nemotron-3.5-lightning:free"][1],
    ),
    FreeModelInfo(
        id=FREE_ROUTER_MODEL,
        name="Free Models Router",
        tier="Auto",
        context_length=200000,
        summary=RANKED_MODEL_METADATA[FREE_ROUTER_MODEL][1],
    ),
]

TASK_MODEL_PREFERENCES: dict[str, list[str]] = {
    "brainstorm": [
        "nvidia/nemotron-3-ultra-550b-a55b:free",
        "google/gemma-4-31b-it:free",
        "nvidia/nemotron-3.5-super-vl:free",
        "google/gemma-4-26b-a4b-it:free",
        "nvidia/nemotron-3.5-lightning:free",
        FREE_ROUTER_MODEL,
    ],
    "general": [
        "google/gemma-4-31b-it:free",
        "google/gemma-4-26b-a4b-it:free",
        "nvidia/nemotron-3.5-lightning:free",
        "nvidia/nemotron-3.5-super-vl:free",
        "nvidia/nemotron-3-ultra-550b-a55b:free",
        FREE_ROUTER_MODEL,
    ],
    "challenge": [
        "nvidia/nemotron-3-ultra-550b-a55b:free",
        "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
        "google/gemma-4-31b-it:free",
        FREE_ROUTER_MODEL,
    ],
}


class PaidModelBlockedError(ValueError):
    """Raised whenever a requested model fails free-only verification."""


class AIConfigurationError(RuntimeError):
    """Raised when OpenRouter credentials are missing or invalid."""


class AIUpstreamError(RuntimeError):
    """Raised when all free OpenRouter models fail or exhaust rate limits."""


@dataclass
class _CatalogCache:
    models: list[FreeModelInfo] | None = None
    fetched_at: float = 0.0
    last_reachable: bool = False


_catalog_cache = _CatalogCache()


def clear_model_cache() -> None:
    """Clear in-memory OpenRouter catalog cache (useful for tests)."""
    _catalog_cache.models = None
    _catalog_cache.fetched_at = 0.0
    _catalog_cache.last_reachable = False


def is_free_model_id(model_id: str) -> bool:
    """Return True only for OpenRouter's free router or explicit `:free` variants."""
    cleaned = model_id.strip()
    return cleaned == FREE_ROUTER_MODEL or cleaned.endswith(":free")


def is_zero_pricing(pricing: dict[str, Any] | None) -> bool:
    """Verify every pricing field on an OpenRouter model is strictly zero."""
    if not isinstance(pricing, dict) or not pricing:
        return False
    if "prompt" not in pricing or "completion" not in pricing:
        return False

    for value in pricing.values():
        if value is None:
            continue
        try:
            if Decimal(str(value)) != Decimal("0"):
                return False
        except (InvalidOperation, ValueError):
            return False
    return True


def _is_text_output_model(raw_model: dict[str, Any]) -> bool:
    arch = raw_model.get("architecture")
    if not isinstance(arch, dict):
        return True
    out_modalities = arch.get("output_modalities")
    if isinstance(out_modalities, list) and out_modalities:
        return "text" in out_modalities
    return True


def parse_free_models_from_catalog(raw_models: list[dict[str, Any]]) -> list[FreeModelInfo]:
    """Filter OpenRouter catalog payload to strictly verified $0/$0 free chat models."""
    tier_order = {"S": 0, "A": 1, "B": 2, "Auto": 3}
    rank_index = {mid: idx for idx, mid in enumerate(RANKED_MODEL_METADATA)}
    parsed: list[FreeModelInfo] = []

    for item in raw_models:
        model_id = str(item.get("id") or "").strip()
        if not model_id or not is_free_model_id(model_id):
            continue
        if not is_zero_pricing(item.get("pricing")):
            continue
        if not _is_text_output_model(item):
            continue

        tier, default_summary = RANKED_MODEL_METADATA.get(
            model_id,
            ("B", "Verified zero-cost OpenRouter free model"),
        )
        raw_ctx = item.get("context_length")
        context_length = int(raw_ctx) if isinstance(raw_ctx, int) and raw_ctx > 0 else None
        parsed.append(
            FreeModelInfo(
                id=model_id,
                name=str(item.get("name") or model_id),
                tier=tier,  # type: ignore[arg-type]
                context_length=context_length,
                summary=default_summary,
                is_free_verified=True,
            )
        )

    parsed.sort(
        key=lambda m: (
            tier_order.get(m.tier, 99),
            rank_index.get(m.id, 999),
            m.id,
        )
    )
    return parsed


async def fetch_free_models(*, force_refresh: bool = False) -> tuple[list[FreeModelInfo], bool]:
    """Fetch and cache strictly verified free models from OpenRouter.

    Returns `(models, live_reachable)`. If OpenRouter cannot be reached, returns
    the curated `FALLBACK_FREE_CATALOG` (still strictly `:free` / `openrouter/free`).
    """
    now = time.monotonic()
    ttl = max(settings.OPENROUTER_MODELS_CACHE_TTL_SECONDS, 0)
    if (
        not force_refresh
        and _catalog_cache.models is not None
        and (now - _catalog_cache.fetched_at) < ttl
    ):
        return _catalog_cache.models, _catalog_cache.last_reachable

    models_url = f"{settings.OPENROUTER_BASE_URL.rstrip('/')}/models"
    try:
        async with httpx.AsyncClient(timeout=15.0) as http_client:
            resp = await http_client.get(models_url)
            resp.raise_for_status()
            payload = resp.json()
        raw_list = payload.get("data", []) if isinstance(payload, dict) else []
        free_models = parse_free_models_from_catalog(raw_list)
        if not free_models:
            free_models = list(FALLBACK_FREE_CATALOG)
        _catalog_cache.models = free_models
        _catalog_cache.fetched_at = now
        _catalog_cache.last_reachable = True
        return free_models, True
    except Exception:
        if _catalog_cache.models is not None:
            return _catalog_cache.models, False
        return list(FALLBACK_FREE_CATALOG), False


def build_free_candidate_chain(
    requested_model: str | None,
    catalog: list[FreeModelInfo],
    *,
    task_type: str = "brainstorm",
) -> list[str]:
    """Resolve an ordered list of verified free-only candidate model IDs.

    Raises PaidModelBlockedError if an explicit non-free or unverified model ID
    is requested.
    """
    verified_ids = {m.id for m in catalog if is_free_model_id(m.id)}
    selected = (requested_model or settings.DEFAULT_MODEL or "auto").strip()

    if not selected or selected == "auto":
        preferred = TASK_MODEL_PREFERENCES.get(task_type, TASK_MODEL_PREFERENCES["brainstorm"])
        chain = [mid for mid in preferred if mid in verified_ids]
        for model in catalog:
            if is_free_model_id(model.id) and model.id not in chain:
                chain.append(model.id)
        if FREE_ROUTER_MODEL not in chain:
            chain.append(FREE_ROUTER_MODEL)
        return chain

    if not is_free_model_id(selected):
        raise PaidModelBlockedError(
            f"Blocked non-free model '{selected}'. Only ':free' models and "
            f"'{FREE_ROUTER_MODEL}' are permitted."
        )

    if verified_ids and selected not in verified_ids:
        raise PaidModelBlockedError(
            f"Model '{selected}' is not in the currently verified $0/$0 OpenRouter free catalog."
        )

    chain = [selected]
    if selected != FREE_ROUTER_MODEL and (
        FREE_ROUTER_MODEL in verified_ids or not verified_ids
    ):
        chain.append(FREE_ROUTER_MODEL)
    return chain


def get_openrouter_client() -> AsyncOpenAI:
    """Construct an AsyncOpenAI client configured for OpenRouter."""
    api_key = settings.OPENROUTER_API_KEY.strip()
    if not api_key:
        raise AIConfigurationError(
            "OPENROUTER_API_KEY is not configured. Add a free OpenRouter API key to .env."
        )

    return AsyncOpenAI(
        base_url=settings.OPENROUTER_BASE_URL.rstrip("/"),
        api_key=api_key,
        timeout=settings.OPENROUTER_TIMEOUT_SECONDS,
    )


async def get_openrouter_status() -> OpenRouterStatusResponse:
    """Report OpenRouter configuration and live free-catalog reachability."""
    configured = bool(settings.OPENROUTER_API_KEY.strip())
    models, reachable = await fetch_free_models(force_refresh=True)
    if not configured:
        detail = "OPENROUTER_API_KEY is not set; add a free key from openrouter.ai/keys."
    elif reachable:
        detail = f"OpenRouter reachable with {len(models)} verified free models."
    else:
        detail = "OpenRouter API unreachable right now; using fallback free catalog."

    return OpenRouterStatusResponse(
        configured=configured,
        reachable=reachable,
        free_only_enforced=True,
        free_model_count=len(models),
        default_model=settings.DEFAULT_MODEL,
        detail=detail,
    )


def _openrouter_headers() -> dict[str, str]:
    """Build standard OpenRouter attribution headers."""
    referer = settings.CORS_ORIGINS[0] if settings.CORS_ORIGINS else "http://localhost:3000"
    return {
        "HTTP-Referer": referer,
        "X-Title": settings.APP_NAME,
    }


async def complete_free_prompt(
    *,
    messages: list[dict[str, str]],
    requested_model: str | None = None,
    task_type: str = "general",
    temperature: float = 0.25,
    max_tokens: int = 1600,
    client: AsyncOpenAI | None = None,
) -> tuple[str, str, bool]:
    """Run a non-streaming completion strictly against verified free OpenRouter models.

    Returns `(content, resolved_model, fallback_used)`.
    """
    catalog, _ = await fetch_free_models()
    chain_task = "challenge" if task_type == "challenge" else "general"
    candidates = build_free_candidate_chain(requested_model, catalog, task_type=chain_task)
    ai_client = client or get_openrouter_client()
    extra_headers = _openrouter_headers()
    reasoning_effort = "low" if task_type == "challenge" else "none"

    last_error: Exception | None = None
    for idx, model_id in enumerate(candidates):
        if not is_free_model_id(model_id):
            raise PaidModelBlockedError(f"Refusing non-free model call: {model_id}")

        try:
            response = await ai_client.chat.completions.create(
                model=model_id,
                messages=messages,  # type: ignore[arg-type]
                temperature=temperature,
                max_tokens=max_tokens,
                stream=False,
                extra_headers=extra_headers,
                extra_body={"reasoning": {"effort": reasoning_effort}},
                timeout=min(settings.OPENROUTER_TIMEOUT_SECONDS, 25.0),
            )
            if not getattr(response, "choices", None):
                last_error = AIUpstreamError(f"Model '{model_id}' returned no choices.")
                continue
            content = (getattr(response.choices[0].message, "content", None) or "").strip()
            if content:
                return content, model_id, idx > 0
            last_error = AIUpstreamError(f"Model '{model_id}' returned an empty response.")
        except (APIStatusError, OpenAIError, httpx.HTTPError) as exc:
            last_error = exc
            continue

    raise AIUpstreamError(
        f"All verified free models failed for structured completion: {last_error}"
    )


async def generate_session_title(
    *,
    user_message: str,
    assistant_reply: str = "",
    requested_model: str | None = None,
) -> str | None:
    """Summarize the first turn into a concise 2-5 word title using verified free models."""
    api_key = settings.OPENROUTER_API_KEY.strip()
    if not api_key or api_key.startswith("sk-or-test"):
        return None
    try:
        content, _model, _fallback = await complete_free_prompt(
            messages=[
                {
                    "role": "system",
                    "content": (
                        "Generate a concise, clear 2 to 5 word conversation title "
                        "summarizing the topic. Return ONLY the title in Title Case "
                        "with no quotes, markdown, or trailing punctuation."
                    ),
                },
                {
                    "role": "user",
                    "content": (
                        f"User prompt: {user_message.strip()[:500]}\n"
                        f"Assistant opening: {assistant_reply.strip()[:300]}"
                    ),
                },
            ],
            requested_model=requested_model,
            task_type="general",
            temperature=0.2,
            max_tokens=24,
        )
    except Exception:
        return None

    first_line = content.strip().splitlines()[0] if content.strip() else ""
    cleaned = " ".join(first_line.strip(" \"'`#*:-").split()).rstrip(".!?:;")
    if not cleaned or len(cleaned) > 72:
        return None
    return cleaned


async def stream_free_completion(
    *,
    messages: list[dict[str, str]],
    requested_model: str | None = None,
    task_type: str = "brainstorm",
    temperature: float = 0.85,
    client: AsyncOpenAI | None = None,
) -> AsyncIterator[dict[str, Any]]:
    """Stream tokens from OpenRouter using strictly free models with automatic fallback.

    Yields structured dicts:
      - {"type": "meta", "model": <resolved_model>, "fallback_used": <bool>}
      - {"type": "token", "content": <text_delta>}
    """
    catalog, _ = await fetch_free_models()
    candidates = build_free_candidate_chain(requested_model, catalog, task_type=task_type)
    ai_client = client or get_openrouter_client()
    extra_headers = _openrouter_headers()

    last_error: Exception | None = None
    for idx, model_id in enumerate(candidates):
        # Double-check invariant right before every outbound call: never call non-free model.
        if not is_free_model_id(model_id):
            raise PaidModelBlockedError(f"Refusing non-free model call: {model_id}")

        emitted_any = False
        try:
            stream = await ai_client.chat.completions.create(
                model=model_id,
                messages=messages,  # type: ignore[arg-type]
                temperature=temperature,
                stream=True,
                extra_headers=extra_headers,
            )

            meta_sent = False
            async for chunk in stream:
                if not getattr(chunk, "choices", None):
                    continue
                delta = chunk.choices[0].delta
                content = getattr(delta, "content", None)
                if not content:
                    continue
                if not meta_sent:
                    yield {
                        "type": "meta",
                        "model": model_id,
                        "fallback_used": idx > 0,
                    }
                    meta_sent = True
                emitted_any = True
                yield {"type": "token", "content": content}

            if emitted_any:
                return
            last_error = AIUpstreamError(f"Model '{model_id}' returned an empty stream.")
        except (APIStatusError, OpenAIError, httpx.HTTPError) as exc:
            last_error = exc
            if emitted_any:
                # Stream already started mid-response; do not splice two models together.
                raise AIUpstreamError(
                    f"Stream interrupted while receiving from '{model_id}': {exc}"
                ) from exc
            # Otherwise fall through cleanly to the next verified free model.
            continue

    raise AIUpstreamError(
        f"All verified free models are currently unavailable or rate-limited: {last_error}"
    )
