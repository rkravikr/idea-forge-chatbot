"""Tests for JWT + httpOnly cookie authentication endpoints and security edge cases."""

import uuid
from datetime import UTC, datetime, timedelta

import jwt
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.models.user import User
from app.services.auth_service import create_access_token


def test_register_creates_user_sets_httponly_cookie_and_hides_password_hash(
    client: TestClient,
    db_session: Session,
) -> None:
    response = client.post(
        "/api/auth/register",
        json={
            "name": "  Ada Lovelace  ",
            "email": "  Ada@Example.COM ",
            "password": "StrongPassword123!",
        },
    )
    assert response.status_code == 201
    payload = response.json()
    assert payload["user"]["name"] == "Ada Lovelace"
    assert payload["user"]["email"] == "ada@example.com"
    assert "password_hash" not in payload["user"]
    assert "password" not in payload["user"]

    set_cookie = response.headers.get("set-cookie", "")
    assert f"{settings.AUTH_COOKIE_NAME}=" in set_cookie
    assert "httponly" in set_cookie.lower()
    assert "samesite=lax" in set_cookie.lower()

    db_user = db_session.scalar(select(User).where(User.email == "ada@example.com"))
    assert db_user is not None
    assert db_user.password_hash != "StrongPassword123!"
    assert db_user.password_hash.startswith("$2")


def test_register_duplicate_email_case_insensitive_returns_409(client: TestClient) -> None:
    first = client.post(
        "/api/auth/register",
        json={"name": "User One", "email": "dup@example.com", "password": "Password123!"},
    )
    assert first.status_code == 201

    second = client.post(
        "/api/auth/register",
        json={"name": "User Two", "email": "DUP@Example.com", "password": "Password123!"},
    )
    assert second.status_code == 409
    assert "already exists" in second.json()["detail"].lower()


@pytest.mark.parametrize(
    ("name", "email", "password"),
    [
        ("   ", "valid@example.com", "Password123!"),
        ("Ada", "not-an-email", "Password123!"),
        ("Ada", "bad@", "Password123!"),
        ("Ada", "@example.com", "Password123!"),
        ("Ada", "a b@example.com", "Password123!"),
        ("Ada", "valid@example.com", "short"),
        ("Ada", "valid@example.com", "x" * 73),
        ("Ada", "valid@example.com", "é" * 40),
    ],
)
def test_register_rejects_invalid_boundary_inputs(
    client: TestClient,
    name: str,
    email: str,
    password: str,
) -> None:
    response = client.post(
        "/api/auth/register",
        json={"name": name, "email": email, "password": password},
    )
    assert response.status_code == 422


def test_login_logout_and_me_lifecycle(client: TestClient) -> None:
    reg = client.post(
        "/api/auth/register",
        json={"name": "Grace Hopper", "email": "grace@example.com", "password": "Password123!"},
    )
    assert reg.status_code == 201

    me_initial = client.get("/api/auth/me")
    assert me_initial.status_code == 200
    assert me_initial.json()["email"] == "grace@example.com"

    logout_res = client.post("/api/auth/logout")
    assert logout_res.status_code == 200
    assert logout_res.json()["detail"] == "Logged out successfully"

    me_after_logout = client.get("/api/auth/me")
    assert me_after_logout.status_code == 401

    login_res = client.post(
        "/api/auth/login",
        json={"email": " GRACE@example.com ", "password": "Password123!"},
    )
    assert login_res.status_code == 200
    assert login_res.json()["user"]["name"] == "Grace Hopper"

    me_after_login = client.get("/api/auth/me")
    assert me_after_login.status_code == 200
    assert me_after_login.json()["email"] == "grace@example.com"


def test_login_invalid_credentials_return_uniform_401(client: TestClient) -> None:
    client.post(
        "/api/auth/register",
        json={"name": "Alan Turing", "email": "alan@example.com", "password": "Password123!"},
    )
    client.post("/api/auth/logout")

    wrong_pw = client.post(
        "/api/auth/login",
        json={"email": "alan@example.com", "password": "WrongPassword!"},
    )
    unknown_email = client.post(
        "/api/auth/login",
        json={"email": "nobody@example.com", "password": "WrongPassword!"},
    )

    assert wrong_pw.status_code == 401
    assert unknown_email.status_code == 401
    assert wrong_pw.json()["detail"] == "Invalid email or password"
    assert unknown_email.json()["detail"] == "Invalid email or password"


def test_me_rejects_tampered_expired_wrong_type_alg_none_and_deleted_user(
    client: TestClient,
    db_session: Session,
) -> None:
    # Unauthenticated
    assert client.get("/api/auth/me").status_code == 401

    # Malformed token
    client.cookies.set(settings.AUTH_COOKIE_NAME, "not.a.jwt")
    assert client.get("/api/auth/me").status_code == 401

    # Wrong signature
    wrong_sig = jwt.encode(
        {
            "sub": str(uuid.uuid4()),
            "type": "access",
            "iat": datetime.now(UTC),
            "exp": datetime.now(UTC) + timedelta(minutes=10),
        },
        "wrong-secret-key",
        algorithm="HS256",
    )
    client.cookies.set(settings.AUTH_COOKIE_NAME, wrong_sig)
    assert client.get("/api/auth/me").status_code == 401

    # alg=none token forgery attempt
    alg_none = jwt.encode(
        {
            "sub": str(uuid.uuid4()),
            "type": "access",
            "iat": datetime.now(UTC),
            "exp": datetime.now(UTC) + timedelta(minutes=10),
        },
        "",
        algorithm="none",
    )
    client.cookies.set(settings.AUTH_COOKIE_NAME, alg_none)
    assert client.get("/api/auth/me").status_code == 401

    # Wrong token type
    wrong_type = jwt.encode(
        {
            "sub": str(uuid.uuid4()),
            "type": "refresh",
            "iat": datetime.now(UTC),
            "exp": datetime.now(UTC) + timedelta(minutes=10),
        },
        settings.SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM,
    )
    client.cookies.set(settings.AUTH_COOKIE_NAME, wrong_type)
    assert client.get("/api/auth/me").status_code == 401

    # Expired token
    expired = create_access_token(uuid.uuid4(), expires_delta=timedelta(seconds=-5))
    client.cookies.set(settings.AUTH_COOKIE_NAME, expired)
    assert client.get("/api/auth/me").status_code == 401

    # Valid token for deleted/non-existent user
    client.cookies.clear()
    ghost_token = create_access_token(uuid.uuid4())
    bearer_res = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {ghost_token}"},
    )
    assert bearer_res.status_code == 401

    # Valid Bearer token for real user works too
    client.post(
        "/api/auth/register",
        json={"name": "Bearer User", "email": "bearer@example.com", "password": "Password123!"},
    )
    user = db_session.scalar(select(User).where(User.email == "bearer@example.com"))
    assert user is not None
    client.post("/api/auth/logout")
    valid_token = create_access_token(user.id)
    ok_res = client.get("/api/auth/me", headers={"Authorization": f"Bearer {valid_token}"})
    assert ok_res.status_code == 200
    assert ok_res.json()["email"] == "bearer@example.com"


def test_patch_me_updates_name_and_avatar_safely(
    client: TestClient,
    db_session: Session,
) -> None:
    reg = client.post(
        "/api/auth/register",
        json={"name": "Aria Original", "email": "profile@example.com", "password": "Password123!"},
    )
    assert reg.status_code == 201
    assert reg.json()["user"]["avatar_url"] is None

    # Tiny valid 1x1 PNG base64
    sample_png = (
        "data:image/png;base64,"
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
    )

    res_avatar = client.patch("/api/auth/me", json={"avatar_url": sample_png})
    assert res_avatar.status_code == 200
    assert res_avatar.json()["name"] == "Aria Original"
    assert res_avatar.json()["avatar_url"] == sample_png

    # Updating only name preserves existing avatar_url
    res_name = client.patch("/api/auth/me", json={"name": "  Aria Updated  "})
    assert res_name.status_code == 200
    assert res_name.json()["name"] == "Aria Updated"
    assert res_name.json()["avatar_url"] == sample_png

    # Explicitly clearing avatar_url removes it
    res_clear = client.patch("/api/auth/me", json={"avatar_url": None})
    assert res_clear.status_code == 200
    assert res_clear.json()["avatar_url"] is None

    db_user = db_session.scalar(select(User).where(User.email == "profile@example.com"))
    assert db_user is not None
    assert db_user.name == "Aria Updated"
    assert db_user.avatar_url is None


@pytest.mark.parametrize(
    "payload",
    [
        {"name": "   "},
        {"avatar_url": "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4="},
        {"avatar_url": "https://example.com/evil.png"},
        {"avatar_url": "data:image/png;base64,not-valid-base64!!!"},
    ],
)
def test_patch_me_rejects_invalid_name_or_avatar(
    client: TestClient,
    payload: dict[str, object],
) -> None:
    client.post(
        "/api/auth/register",
        json={"name": "Guard User", "email": "guard@example.com", "password": "Password123!"},
    )
    res = client.patch("/api/auth/me", json=payload)
    assert res.status_code == 422
