"""OpenRouter free model discovery and status endpoints."""

from typing import Annotated

from fastapi import APIRouter, Depends

from app.config import settings
from app.models.user import User
from app.schemas.model import FreeModelInfo, ModelsListResponse, OpenRouterStatusResponse
from app.services.ai_service import fetch_free_models, get_openrouter_status
from app.utils.dependencies import get_current_user

router = APIRouter(prefix="/api/models", tags=["models"])


@router.get("", response_model=ModelsListResponse)
async def list_free_models(
    _current_user: Annotated[User, Depends(get_current_user)],
) -> ModelsListResponse:
    """List curated and live-verified $0/$0 OpenRouter free models."""
    models, _ = await fetch_free_models()
    auto_entry = FreeModelInfo(
        id="auto",
        name="Auto-Select (Best Free)",
        tier="Auto",
        context_length=None,
        summary="Tries top S/A-tier free models with automatic rate-limit fallback",
        is_free_verified=True,
    )
    filtered = [auto_entry, *models]
    return ModelsListResponse(
        default_model=settings.DEFAULT_MODEL,
        free_only_enforced=True,
        models=filtered,
    )


@router.get("/status", response_model=OpenRouterStatusResponse)
async def openrouter_status() -> OpenRouterStatusResponse:
    """Health check for OpenRouter API key and free-model catalog reachability."""
    return await get_openrouter_status()
