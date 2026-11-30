"""Pydantic schemas for brainstorming templates."""

import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator


def _clean_non_empty(value: str, *, field_name: str) -> str:
    cleaned = value.strip()
    if not cleaned:
        raise ValueError(f"{field_name} cannot be empty")
    return cleaned


class TemplateStepSchema(BaseModel):
    """Single guided step inside a brainstorming template."""

    step: int = Field(..., ge=1)
    title: str = Field(..., min_length=1, max_length=120)
    prompt: str = Field(..., min_length=1, max_length=2000)

    @field_validator("title", "prompt")
    @classmethod
    def strip_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Step title and prompt cannot be empty")
        return cleaned


class TemplateCreate(BaseModel):
    """Payload to create a custom user-defined brainstorming template."""

    name: str = Field(..., min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=1000)
    category: str | None = Field(default="custom", max_length=100)
    system_prompt: str = Field(..., min_length=1, max_length=8000)
    steps: list[TemplateStepSchema] | None = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        cleaned = " ".join(value.strip().split())
        if not cleaned:
            raise ValueError("Template name cannot be empty")
        return cleaned

    @field_validator("system_prompt")
    @classmethod
    def validate_system_prompt(cls, value: str) -> str:
        return _clean_non_empty(value, field_name="System prompt")

    @field_validator("description", "category")
    @classmethod
    def normalize_optional(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class TemplatePublic(BaseModel):
    """Serialized brainstorming template."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    description: str | None
    category: str | None
    system_prompt: str
    steps: list[TemplateStepSchema] | None
    is_built_in: bool
    created_at: datetime


class TemplateListResponse(BaseModel):
    """List of available built-in and custom templates."""

    templates: list[TemplatePublic]
    total: int
