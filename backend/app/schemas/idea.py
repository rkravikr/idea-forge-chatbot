"""Pydantic schemas for extracted and manual brainstorming ideas."""

import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.idea import IdeaStatus
from app.prompts.refinement import RefinementAction


def _clean_tags(raw: list[str] | None) -> list[str]:
    if not raw:
        return []
    seen: set[str] = set()
    cleaned: list[str] = []
    for item in raw:
        tag = str(item).strip().lower()
        if not tag:
            continue
        tag = tag[:40]
        if tag not in seen:
            seen.add(tag)
            cleaned.append(tag)
        if len(cleaned) >= 10:
            break
    return cleaned


class IdeaCreate(BaseModel):
    """Request payload for creating a brainstorming idea card manually."""

    title: str = Field(min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=4000)
    category: str | None = Field(default=None, max_length=100)
    tags: list[str] = Field(default_factory=list)
    priority: int | None = Field(default=None, ge=1, le=5)
    status: IdeaStatus = IdeaStatus.RAW
    message_id: uuid.UUID | None = None
    parent_idea_id: uuid.UUID | None = None

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str) -> str:
        trimmed = value.strip()
        if not trimmed:
            raise ValueError("Idea title cannot be empty")
        return trimmed

    @field_validator("description", "category")
    @classmethod
    def strip_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        trimmed = value.strip()
        return trimmed or None

    @field_validator("tags")
    @classmethod
    def sanitize_tags(cls, value: list[str]) -> list[str]:
        return _clean_tags(value)


class IdeaUpdate(BaseModel):
    """Request payload for updating an existing idea card."""

    title: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=4000)
    category: str | None = Field(default=None, max_length=100)
    tags: list[str] | None = None
    priority: int | None = Field(default=None, ge=1, le=5)
    status: IdeaStatus | None = None

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str | None) -> str | None:
        if value is None:
            return None
        trimmed = value.strip()
        if not trimmed:
            raise ValueError("Idea title cannot be empty")
        return trimmed

    @field_validator("description", "category")
    @classmethod
    def strip_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        trimmed = value.strip()
        return trimmed or None

    @field_validator("tags")
    @classmethod
    def sanitize_tags(cls, value: list[str] | None) -> list[str] | None:
        if value is None:
            return None
        return _clean_tags(value)


class IdeaExtractRequest(BaseModel):
    """Request payload for extracting structured ideas from chat content."""

    message_id: uuid.UUID | None = None
    text: str | None = Field(default=None, max_length=16000)
    model: str | None = Field(default=None, max_length=120)
    max_ideas: int = Field(default=8, ge=1, le=20)


class IdeaPublic(BaseModel):
    """Public representation of a persisted idea card."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    session_id: uuid.UUID
    message_id: uuid.UUID | None
    title: str
    description: str | None
    category: str | None
    tags: list[str]
    priority: int | None
    status: IdeaStatus
    parent_idea_id: uuid.UUID | None
    created_at: datetime
    updated_at: datetime


class IdeaListResponse(BaseModel):
    """Response wrapper containing ideas belonging to a session."""

    ideas: list[IdeaPublic]
    total: int


class IdeaExtractResponse(BaseModel):
    """Result summary returned after extracting idea cards from chat."""

    extracted: list[IdeaPublic]
    created_count: int
    skipped_duplicates: int
    method: Literal["ai", "heuristic", "hybrid"]
    model: str | None = None


class ChatRefineRequest(BaseModel):
    """Request payload for refining one or more idea cards with AI."""

    action: RefinementAction
    idea_ids: list[uuid.UUID] = Field(min_length=1, max_length=6)
    instructions: str | None = Field(default=None, max_length=2000)
    model: str | None = Field(default=None, max_length=120)
    create_child_card: bool = True


class ChatRefineResponse(BaseModel):
    """Result returned after refining one or more idea cards."""

    action: RefinementAction
    session_id: uuid.UUID
    model: str
    fallback_used: bool
    analysis: str
    message_id: uuid.UUID
    refined_idea: IdeaPublic | None = None
    parent_idea_ids: list[uuid.UUID]

