"""FastAPI application entry point."""

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers.auth import router as auth_router
from app.routers.chat import router as chat_router
from app.routers.export import router as export_router
from app.routers.health import router as health_router
from app.routers.ideas import router as ideas_router
from app.routers.models import router as models_router
from app.routers.sessions import router as sessions_router
from app.routers.templates import router as templates_router
from app.services.ai_service import (
    reset_request_openrouter_api_key,
    set_request_openrouter_api_key,
)

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    """Handle application startup and shutdown lifecycle."""
    logger.info("Starting %s backend in %s mode", settings.APP_NAME, settings.APP_ENV)
    yield
    logger.info("Shutting down %s backend", settings.APP_NAME)


def create_app() -> FastAPI:
    """Construct and configure the FastAPI application instance."""
    application = FastAPI(
        title=f"{settings.APP_NAME} API",
        version="0.1.1",
        description="Backend API for the brainstorming and idea generator chatbot.",
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["Content-Disposition"],
    )

    @application.middleware("http")
    async def bind_client_openrouter_key(request: Request, call_next):
        token = set_request_openrouter_api_key(
            request.headers.get("X-OpenRouter-Api-Key")
        )
        try:
            return await call_next(request)
        finally:
            reset_request_openrouter_api_key(token)

    application.include_router(health_router)
    application.include_router(auth_router)
    application.include_router(models_router)
    application.include_router(sessions_router)
    application.include_router(templates_router)
    application.include_router(chat_router)
    application.include_router(ideas_router)
    application.include_router(export_router)

    @application.get("/", tags=["root"])
    def root() -> dict[str, str]:
        return {
            "app": settings.APP_NAME,
            "environment": settings.APP_ENV,
            "docs": "/docs",
            "health": "/api/health",
        }

    return application


app = create_app()
