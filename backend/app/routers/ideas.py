"""Brainstorming ideas CRUD and extraction routes."""

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.idea import IdeaStatus
from app.models.user import User
from app.schemas.auth import MessageResponse
from app.schemas.idea import (
    IdeaCreate,
    IdeaExtractRequest,
    IdeaExtractResponse,
    IdeaListResponse,
    IdeaPublic,
    IdeaUpdate,
)
from app.schemas.mindmap import MindMapGenerateRequest, MindMapResponse
from app.services.ai_service import (
    AIConfigurationError,
    AIUpstreamError,
    PaidModelBlockedError,
)
from app.services.idea_service import (
    create_session_idea,
    delete_user_idea,
    extract_ideas_for_session,
    get_owned_idea,
    list_session_ideas,
    update_user_idea,
)
from app.services.mindmap_service import generate_ai_mindmap, get_session_mindmap
from app.utils.dependencies import get_current_user

router = APIRouter(tags=["ideas"])


@router.get("/api/sessions/{session_id}/ideas", response_model=IdeaListResponse)
def list_ideas(
    session_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    status_filter: Annotated[IdeaStatus | None, Query(alias="status")] = None,
    category: Annotated[str | None, Query(max_length=100)] = None,
    q: Annotated[str | None, Query(max_length=100)] = None,
) -> IdeaListResponse:
    """List extracted and manual ideas for an owned brainstorming session."""
    ideas = list_session_ideas(
        db,
        session_id=session_id,
        user_id=current_user.id,
        status_filter=status_filter,
        category=category,
        search=q,
    )
    return IdeaListResponse(
        ideas=[IdeaPublic.model_validate(item) for item in ideas],
        total=len(ideas),
    )


@router.post(
    "/api/sessions/{session_id}/ideas",
    response_model=IdeaPublic,
    status_code=status.HTTP_201_CREATED,
)
def create_idea(
    session_id: uuid.UUID,
    payload: IdeaCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> IdeaPublic:
    """Create a manual idea card inside an owned session."""
    idea = create_session_idea(
        db,
        session_id=session_id,
        user_id=current_user.id,
        payload=payload,
    )
    return IdeaPublic.model_validate(idea)


@router.post("/api/sessions/{session_id}/ideas/extract", response_model=IdeaExtractResponse)
async def extract_ideas(
    session_id: uuid.UUID,
    payload: IdeaExtractRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> IdeaExtractResponse:
    """Extract structured idea cards from a session's assistant messages or text."""
    try:
        created, skipped, method, resolved_model = await extract_ideas_for_session(
            db,
            session_id=session_id,
            user_id=current_user.id,
            message_id=payload.message_id,
            text=payload.text,
            model=payload.model,
            max_ideas=payload.max_ideas,
        )
    except PaidModelBlockedError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    return IdeaExtractResponse(
        extracted=[IdeaPublic.model_validate(item) for item in created],
        created_count=len(created),
        skipped_duplicates=skipped,
        method=method,  # type: ignore[arg-type]
        model=resolved_model,
    )


@router.patch("/api/ideas/{idea_id}", response_model=IdeaPublic)
def update_idea(
    idea_id: uuid.UUID,
    payload: IdeaUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> IdeaPublic:
    """Update title, description, category, tags, priority, or status on an owned idea."""
    idea = get_owned_idea(db, idea_id=idea_id, user_id=current_user.id)
    updated = update_user_idea(db, idea=idea, payload=payload)
    return IdeaPublic.model_validate(updated)


@router.delete("/api/ideas/{idea_id}", response_model=MessageResponse)
def delete_idea(
    idea_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> MessageResponse:
    """Delete an owned idea card."""
    idea = get_owned_idea(db, idea_id=idea_id, user_id=current_user.id)
    delete_user_idea(db, idea=idea)
    return MessageResponse(detail="Idea deleted")


@router.get("/api/sessions/{session_id}/mindmap", response_model=MindMapResponse)
def get_mindmap(
    session_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    include_archived: bool = False,
) -> MindMapResponse:
    """Return structured nodes, edges, and branches for a session's mind map."""
    return get_session_mindmap(
        db,
        session_id=session_id,
        user_id=current_user.id,
        include_archived=include_archived,
    )


@router.post("/api/sessions/{session_id}/mindmap/ai", response_model=MindMapResponse)
async def cluster_mindmap_with_ai(
    session_id: uuid.UUID,
    payload: MindMapGenerateRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> MindMapResponse:
    """Use a verified free OpenRouter model to cluster session ideas into branches."""
    try:
        return await generate_ai_mindmap(
            db,
            session_id=session_id,
            user_id=current_user.id,
            model=payload.model,
            include_archived=payload.include_archived,
        )
    except PaidModelBlockedError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except AIConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except AIUpstreamError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc

