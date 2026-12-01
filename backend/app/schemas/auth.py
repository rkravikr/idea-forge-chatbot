"""Pydantic schemas for authentication requests and user responses."""

import base64
import binascii
import re
import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
AVATAR_DATA_URL_PREFIX_REGEX = re.compile(
    r"^data:image/(?:png|jpeg|jpg|webp|gif);base64,",
    re.IGNORECASE,
)
MAX_AVATAR_DATA_URL_LENGTH = 450_000


def _normalize_and_validate_email(value: str) -> str:
    cleaned = value.strip().lower()
    if not cleaned or len(cleaned) > 320 or not EMAIL_REGEX.match(cleaned):
        raise ValueError("Invalid email address")
    return cleaned


def _validate_password_bytes(value: str) -> str:
    if len(value) < 8:
        raise ValueError("Password must be at least 8 characters long")
    if len(value.encode("utf-8")) > 72:
        raise ValueError("Password must not exceed 72 bytes")
    return value


class RegisterRequest(BaseModel):
    """Payload to register a new user account."""

    name: str = Field(..., min_length=1, max_length=255)
    email: str = Field(..., max_length=320)
    password: str = Field(..., min_length=8, max_length=128)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Name cannot be empty")
        return cleaned

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        return _normalize_and_validate_email(value)

    @field_validator("password")
    @classmethod
    def validate_password(cls, value: str) -> str:
        return _validate_password_bytes(value)


class LoginRequest(BaseModel):
    """Payload to authenticate an existing user."""

    email: str = Field(..., max_length=320)
    password: str = Field(..., min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        return _normalize_and_validate_email(value)


class UpdateProfileRequest(BaseModel):
    """Payload to update the signed-in user's display name and/or avatar."""

    name: str | None = Field(default=None, min_length=1, max_length=255)
    avatar_url: str | None = None

    @field_validator("name")
    @classmethod
    def validate_optional_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Name cannot be empty")
        return cleaned

    @field_validator("avatar_url")
    @classmethod
    def validate_avatar_url(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if len(cleaned) > MAX_AVATAR_DATA_URL_LENGTH:
            raise ValueError("Profile picture image is too large (max ~320 KB)")
        match = AVATAR_DATA_URL_PREFIX_REGEX.match(cleaned)
        if not match:
            raise ValueError(
                "Profile picture must be a PNG, JPEG, WebP, or GIF image"
            )
        encoded_part = cleaned[match.end() :]
        if not encoded_part:
            raise ValueError("Profile picture image data is empty")
        try:
            base64.b64decode(encoded_part, validate=True)
        except (binascii.Error, ValueError) as exc:
            raise ValueError("Profile picture contains invalid image encoding") from exc
        return cleaned


class UserPublic(BaseModel):
    """Publicly safe representation of a User (excludes password_hash)."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    email: str
    avatar_url: str | None = None
    settings: dict[str, Any]
    created_at: datetime
    updated_at: datetime


class AuthResponse(BaseModel):
    """Authenticated session response."""

    user: UserPublic


class MessageResponse(BaseModel):
    """Simple status message payload."""

    detail: str
