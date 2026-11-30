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
from app.schemas.idea import (
    ChatRefineRequest,
    ChatRefineResponse,
    IdeaCreate,
    IdeaExtractRequest,
    IdeaExtractResponse,
    IdeaListResponse,
    IdeaPublic,
    IdeaUpdate,
)
from app.schemas.mindmap import (
    MindMapBranch,
    MindMapEdge,
    MindMapGenerateRequest,
    MindMapNode,
    MindMapNodeData,
    MindMapResponse,
)
from app.schemas.model import (
    FreeModelInfo,
    ModelsListResponse,
    OpenRouterStatusResponse,
)
from app.schemas.session import (
    SessionCreate,
    SessionListResponse,
    SessionPublic,
    SessionUpdate,
)
from app.schemas.template import (
    TemplateCreate,
    TemplateListResponse,
    TemplatePublic,
    TemplateStepSchema,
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
    "SessionCreate",
    "SessionUpdate",
    "SessionPublic",
    "SessionListResponse",
    "IdeaCreate",
    "IdeaUpdate",
    "IdeaExtractRequest",
    "IdeaPublic",
    "IdeaListResponse",
    "IdeaExtractResponse",
    "ChatRefineRequest",
    "ChatRefineResponse",
    "MindMapNodeData",
    "MindMapNode",
    "MindMapEdge",
    "MindMapBranch",
    "MindMapGenerateRequest",
    "MindMapResponse",
    "TemplateStepSchema",
    "TemplateCreate",
    "TemplatePublic",
    "TemplateListResponse",
]
