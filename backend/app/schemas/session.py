"""Pydantic schemas for brainstorming session CRUD endpoints."""

import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.session import FrameworkType, SessionStatus


def _clean_title(value: str) -> str:
    cleaned = " ".join(value.strip().split())
    if not cleaned:
        raise ValueError("Session title cannot be empty")
    return cleaned


class SessionCreate(BaseModel):
    """Payload to create a new brainstorming session."""

    title: str = Field(default="Untitled Brainstorm", min_length=1, max_length=255)
    framework: FrameworkType = FrameworkType.FREEFORM
    template_id: uuid.UUID | None = None
    model: str = Field(default="auto", min_length=1, max_length=255)
    settings: dict[str, Any] = Field(default_factory=dict)

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str) -> str:
        return _clean_title(value)


class SessionUpdate(BaseModel):
    """Payload to update an existing brainstorming session."""

    title: str | None = Field(default=None, min_length=1, max_length=255)
    framework: FrameworkType | None = None
    status: SessionStatus | None = None
    model: str | None = Field(default=None, min_length=1, max_length=255)
    settings: dict[str, Any] | None = None

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return _clean_title(value)


class SessionPublic(BaseModel):
    """Serialized brainstorming session with aggregate counts."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    title: str
    framework: FrameworkType
    template_id: uuid.UUID | None
    status: SessionStatus
    model: str
    settings: dict[str, Any]
    message_count: int = 0
    idea_count: int = 0
    created_at: datetime
    updated_at: datetime


class SessionListResponse(BaseModel):
    """Paginated/filtered list of user sessions."""

    sessions: list[SessionPublic]
    total: int
