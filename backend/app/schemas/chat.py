"""Pydantic schemas for chat streaming and persisted message history."""

import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.message import MessageRole
from app.models.session import FrameworkType


class ChatStreamRequest(BaseModel):
    """Request body for POST /api/chat/stream."""

    session_id: uuid.UUID | None = None
    message: str = Field(..., min_length=1, max_length=16000)
    model: str | None = Field(default=None, max_length=255)
    temperature: float = Field(default=0.85, ge=0.0, le=1.5)

    @field_validator("message")
    @classmethod
    def validate_message(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Message cannot be empty")
        return cleaned


class MessagePublic(BaseModel):
    """Serialized persisted chat message."""

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    id: uuid.UUID
    session_id: uuid.UUID
    role: MessageRole
    content: str
    metadata: dict[str, Any] = Field(
        default_factory=dict,
        validation_alias="extra_metadata",
    )
    order_index: int
    created_at: datetime


class SessionMessagesResponse(BaseModel):
    """Session header details and ordered message history."""

    session_id: uuid.UUID
    title: str
    framework: FrameworkType
    model: str
    messages: list[MessagePublic]
