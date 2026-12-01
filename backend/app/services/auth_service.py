"""Authentication business logic: password hashing, JWT tokens, and user lookup."""

import uuid
from datetime import UTC, datetime, timedelta

import bcrypt
import jwt
from jwt import InvalidTokenError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.models.user import User

# Precomputed dummy hash used when a login email does not exist so timing stays uniform.
_DUMMY_PASSWORD_HASH = bcrypt.hashpw(b"dummy-timing-guard", bcrypt.gensalt())


class AuthenticationError(Exception):
    """Raised when credentials or JWT tokens are invalid."""


class DuplicateEmailError(Exception):
    """Raised when attempting to register with an already-used email."""


def hash_password(plain_password: str) -> str:
    """Hash a plaintext password using bcrypt."""
    hashed = bcrypt.hashpw(plain_password.encode("utf-8"), bcrypt.gensalt())
    return hashed.decode("utf-8")


def verify_password(plain_password: str, password_hash: str) -> bool:
    """Verify a plaintext password against a stored bcrypt hash."""
    try:
        return bcrypt.checkpw(
            plain_password.encode("utf-8"),
            password_hash.encode("utf-8"),
        )
    except ValueError:
        return False


def create_access_token(
    user_id: uuid.UUID,
    *,
    expires_delta: timedelta | None = None,
) -> str:
    """Sign a short-lived JWT access token containing the user's UUID subject."""
    now = datetime.now(UTC)
    expire_at = now + (
        expires_delta
        if expires_delta is not None
        else timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    payload = {
        "sub": str(user_id),
        "type": "access",
        "iat": now,
        "exp": expire_at,
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def decode_access_token(token: str) -> uuid.UUID:
    """Validate an access JWT and return the user UUID subject."""
    try:
        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM],
            options={"require": ["sub", "exp", "type"]},
        )
    except InvalidTokenError as exc:
        raise AuthenticationError("Invalid or expired authentication token") from exc

    if payload.get("type") != "access":
        raise AuthenticationError("Invalid token type")

    subject = payload.get("sub")
    if not isinstance(subject, str):
        raise AuthenticationError("Invalid token subject")

    try:
        return uuid.UUID(subject)
    except ValueError as exc:
        raise AuthenticationError("Malformed token subject") from exc


def register_user(db: Session, *, name: str, email: str, password: str) -> User:
    """Create and persist a new user, rejecting duplicate normalized emails."""
    normalized_email = email.strip().lower()
    existing = db.scalar(select(User).where(User.email == normalized_email))
    if existing is not None:
        raise DuplicateEmailError("An account with this email already exists")

    user = User(
        name=name.strip(),
        email=normalized_email,
        password_hash=hash_password(password),
        settings={},
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def authenticate_user(db: Session, *, email: str, password: str) -> User:
    """Validate user credentials and return the matching User or raise AuthenticationError."""
    normalized_email = email.strip().lower()
    user = db.scalar(select(User).where(User.email == normalized_email))
    if user is None:
        bcrypt.checkpw(password.encode("utf-8"), _DUMMY_PASSWORD_HASH)
        raise AuthenticationError("Invalid email or password")

    if not verify_password(password, user.password_hash):
        raise AuthenticationError("Invalid email or password")

    return user


def update_user_profile(
    db: Session,
    *,
    user: User,
    name: str | None = None,
    avatar_url: str | None = None,
    update_avatar: bool = False,
) -> User:
    """Update a user's display name and/or profile image and persist changes."""
    if name is not None:
        user.name = name.strip()
    if update_avatar:
        user.avatar_url = avatar_url

    db.add(user)
    db.commit()
    db.refresh(user)
    return user
