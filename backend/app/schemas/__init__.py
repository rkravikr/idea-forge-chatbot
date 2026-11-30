"""Pydantic schemas package."""

from pydantic import BaseModel

from app.schemas.auth import (
    AuthResponse,
    LoginRequest,
    MessageResponse,
    RegisterRequest,
    UserPublic,
)
from app.schemas.chat import (
    ChatStreamRequest,
    MessagePublic,
    SessionMessagesResponse,
)
from app.schemas.model import (
    FreeModelInfo,
    ModelsListResponse,
    OpenRouterStatusResponse,
)


class HealthResponse(BaseModel):
    """Health check payload."""

    status: str
    app: str
    environment: str
    database: str


__all__ = [
    "HealthResponse",
    "RegisterRequest",
    "LoginRequest",
    "UserPublic",
    "AuthResponse",
    "MessageResponse",
    "ChatStreamRequest",
    "MessagePublic",
    "SessionMessagesResponse",
    "FreeModelInfo",
    "ModelsListResponse",
    "OpenRouterStatusResponse",
]
