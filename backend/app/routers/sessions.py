"""Brainstorming session CRUD routes."""

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.session import SessionStatus
from app.models.user import User
from app.schemas.auth import MessageResponse
from app.schemas.session import (
    SessionCreate,
    SessionListResponse,
    SessionPublic,
    SessionUpdate,
)
from app.services.ai_service import PaidModelBlockedError
from app.services.session_service import (
    create_user_session,
    delete_user_session,
    get_owned_session,
    list_user_sessions,
    serialize_session,
    update_user_session,
)
from app.utils.dependencies import get_current_user

router = APIRouter(prefix="/api/sessions", tags=["sessions"])


@router.get("", response_model=SessionListResponse)
def list_sessions(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    status_filter: Annotated[SessionStatus | None, Query(alias="status")] = None,
    q: Annotated[str | None, Query(max_length=100)] = None,
) -> SessionListResponse:
    """List brainstorming sessions belonging to the authenticated user."""
    sessions = list_user_sessions(
        db,
        user_id=current_user.id,
        status_filter=status_filter,
        search=q,
    )
    return SessionListResponse(sessions=sessions, total=len(sessions))


@router.post("", response_model=SessionPublic, status_code=status.HTTP_201_CREATED)
def create_session(
    payload: SessionCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> SessionPublic:
    """Create a new brainstorming session."""
    try:
        session = create_user_session(
            db,
            user_id=current_user.id,
            title=payload.title,
            framework=payload.framework,
            template_id=payload.template_id,
            model=payload.model,
            settings_dict=payload.settings,
        )
    except PaidModelBlockedError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    return serialize_session(db, session, message_count=0, idea_count=0)


@router.get("/{session_id}", response_model=SessionPublic)
def get_session(
    session_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> SessionPublic:
    """Retrieve a single brainstorming session owned by the authenticated user."""
    session = get_owned_session(db, session_id=session_id, user_id=current_user.id)
    return serialize_session(db, session)


@router.patch("/{session_id}", response_model=SessionPublic)
def update_session(
    session_id: uuid.UUID,
    payload: SessionUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> SessionPublic:
    """Rename, archive/unarchive, or update settings on an owned session."""
    session = get_owned_session(db, session_id=session_id, user_id=current_user.id)
    try:
        updated = update_user_session(
            db,
            session=session,
            title=payload.title,
            framework=payload.framework,
            session_status=payload.status,
            model=payload.model,
            settings_patch=payload.settings,
        )
    except PaidModelBlockedError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    return serialize_session(db, updated)


@router.delete("/{session_id}", response_model=MessageResponse)
def delete_session(
    session_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> MessageResponse:
    """Delete an owned session and all its messages and ideas."""
    session = get_owned_session(db, session_id=session_id, user_id=current_user.id)
    delete_user_session(db, session=session)
    return MessageResponse(detail="Session deleted")
