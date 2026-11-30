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
