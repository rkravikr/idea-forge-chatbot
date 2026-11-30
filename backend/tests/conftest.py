"""Shared pytest fixtures for isolated backend unit and integration tests."""

from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

import app.models  # noqa: F401  # Ensure all ORM models register with Base.metadata
from app.database import Base, create_db_engine, get_db
from app.main import create_app


def _create_test_engine() -> Engine:
    """Create an isolated in-memory SQLite engine with foreign key enforcement."""
    # StaticPool ensures all connections share the same in-memory SQLite database.
    from sqlalchemy import create_engine, event

    from app.database import _enable_sqlite_foreign_keys

    test_engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
        future=True,
    )
    event.listen(test_engine, "connect", _enable_sqlite_foreign_keys)
    return test_engine


@pytest.fixture()
def db_session() -> Generator[Session, None, None]:
    """Provide a clean SQLAlchemy session backed by an in-memory SQLite DB."""
    test_engine = _create_test_engine()
    Base.metadata.create_all(bind=test_engine)
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)

    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=test_engine)
        test_engine.dispose()


@pytest.fixture()
def client(db_session: Session) -> Generator[TestClient, None, None]:
    """Provide a FastAPI TestClient wired to the isolated test DB session."""
    application = create_app()

    def override_get_db() -> Generator[Session, None, None]:
        yield db_session

    application.dependency_overrides[get_db] = override_get_db
    with TestClient(application) as test_client:
        yield test_client
    application.dependency_overrides.clear()


# Keep unused import warning away while validating create_db_engine is exported.
_ = create_db_engine
