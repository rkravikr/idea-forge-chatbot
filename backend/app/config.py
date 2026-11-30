"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT_DIR = Path(__file__).resolve().parents[2]
BACKEND_DIR = Path(__file__).resolve().parents[1]


class Settings(BaseSettings):
    """Centralized runtime settings.

    Note: APP_NAME defaults to the temporary placeholder name "IdeaForge".
    Update APP_NAME in .env (and NEXT_PUBLIC_APP_NAME for frontend) when
    final branding is chosen.
    """

    model_config = SettingsConfigDict(
        env_file=(ROOT_DIR / ".env", BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "IdeaForge"
    APP_ENV: str = "development"

    BACKEND_PORT: int = 3001
    SECRET_KEY: str = "dev-only-insecure-secret-key-replace-before-production"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7
    AUTH_COOKIE_NAME: str = "access_token"
    AUTH_COOKIE_SAMESITE: Literal["lax", "strict", "none"] = "lax"
    AUTH_COOKIE_SECURE: bool = False
    DATABASE_URL: str = "sqlite:///./backend/app.db"
    CORS_ORIGINS: list[str] = ["http://localhost:3000"]

    OPENROUTER_API_KEY: str = ""
    OPENROUTER_BASE_URL: str = "https://openrouter.ai/api/v1"
    DEFAULT_MODEL: str = "auto"
    OPENROUTER_MODELS_CACHE_TTL_SECONDS: int = 300
    OPENROUTER_TIMEOUT_SECONDS: float = 60.0

    @property
    def cookie_secure(self) -> bool:
        """Require Secure cookies in production or when explicitly enabled."""
        return self.AUTH_COOKIE_SECURE or self.APP_ENV.lower() == "production"

    @property
    def resolved_database_url(self) -> str:
        """Anchor relative SQLite URLs to the monorepo root directory.

        Ensures CLI commands (uvicorn, alembic, pytest, seed) resolve the same
        SQLite file regardless of the working directory they are invoked from.
        """
        prefix = "sqlite:///"
        if not self.DATABASE_URL.startswith(prefix):
            return self.DATABASE_URL

        db_target = self.DATABASE_URL[len(prefix) :]
        if db_target == ":memory:" or db_target.startswith("file:"):
            return self.DATABASE_URL

        # Only re-anchor explicitly relative paths (./... or ../...)
        if db_target.startswith("./") or db_target.startswith("../"):
            resolved_path = (ROOT_DIR / db_target).resolve()
            resolved_path.parent.mkdir(parents=True, exist_ok=True)
            return f"sqlite:///{resolved_path.as_posix()}"

        return self.DATABASE_URL


@lru_cache
def get_settings() -> Settings:
    """Return cached Settings instance."""
    return Settings()


settings = get_settings()
