"""Health and diagnostic routes."""

from typing import Annotated

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.config import settings
from app.database import check_db_connection, get_db
from app.schemas import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
@router.get("/api/health", response_model=HealthResponse)
def health_check(
    response: Response,
    db: Annotated[Session, Depends(get_db)],
) -> HealthResponse:
    """Return service and database readiness status."""
    db_ok = check_db_connection(db)
    if not db_ok:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return HealthResponse(
        status="ok" if db_ok else "degraded",
        app=settings.APP_NAME,
        environment=settings.APP_ENV,
        database="connected" if db_ok else "disconnected",
    )
