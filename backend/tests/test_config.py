"""Tests for centralized settings and database URL path resolution."""

from pathlib import Path

from app.config import ROOT_DIR, Settings


def test_relative_sqlite_url_resolves_against_root() -> None:
    cfg = Settings(DATABASE_URL="sqlite:///./backend/app.db")
    expected = (ROOT_DIR / "backend" / "app.db").resolve().as_posix()
    assert cfg.resolved_database_url == f"sqlite:///{expected}"


def test_memory_sqlite_url_preserved() -> None:
    cfg = Settings(DATABASE_URL="sqlite:///:memory:")
    assert cfg.resolved_database_url == "sqlite:///:memory:"


def test_app_name_centralized_default() -> None:
    cfg = Settings()
    assert cfg.APP_NAME == "IdeaForge"
    assert Path(ROOT_DIR).exists()
