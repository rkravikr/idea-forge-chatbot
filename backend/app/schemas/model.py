"""Pydantic schemas for OpenRouter free model catalog and status."""

from typing import Literal

from pydantic import BaseModel


class FreeModelInfo(BaseModel):
    """Metadata for a verified $0/$0 free OpenRouter model."""

    id: str
    name: str
    tier: Literal["Auto", "S", "A", "B"]
    context_length: int | None = None
    summary: str
    is_free_verified: bool = True


class ModelsListResponse(BaseModel):
    """Response payload for GET /api/models."""

    default_model: str
    free_only_enforced: bool = True
    models: list[FreeModelInfo]


class OpenRouterStatusResponse(BaseModel):
    """Health and readiness status for OpenRouter free-tier integration."""

    configured: bool
    reachable: bool
    free_only_enforced: bool = True
    free_model_count: int
    default_model: str
    detail: str
