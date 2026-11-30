"""Session export routes for Markdown, JSON, and PDF downloads."""

import json
import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.services.export_service import (
    load_export_bundle,
    render_json_export,
    render_markdown_export,
    render_pdf_export,
)
from app.utils.dependencies import get_current_user

router = APIRouter(prefix="/api/export", tags=["export"])


@router.get("/{session_id}/markdown")
def export_session_markdown(
    session_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    include_transcript: bool = True,
    include_archived: bool = False,
) -> Response:
    """Export an owned session, its ideas, and optional transcript as Markdown."""
    bundle = load_export_bundle(
        db,
        session_id=session_id,
        user_id=current_user.id,
        include_archived=include_archived,
    )
    filename, markdown_text = render_markdown_export(
        bundle,
        include_transcript=include_transcript,
    )
    return Response(
        content=markdown_text,
        media_type="text/markdown; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/{session_id}/json")
def export_session_json(
    session_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    include_transcript: bool = True,
    include_archived: bool = False,
) -> Response:
    """Export an owned session and structured ideas/transcript as JSON."""
    bundle = load_export_bundle(
        db,
        session_id=session_id,
        user_id=current_user.id,
        include_archived=include_archived,
    )
    filename, payload = render_json_export(
        bundle,
        include_transcript=include_transcript,
    )
    return Response(
        content=json.dumps(payload, indent=2),
        media_type="application/json; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/{session_id}/pdf")
def export_session_pdf(
    session_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    include_transcript: bool = True,
    include_archived: bool = False,
) -> Response:
    """Export an owned session report as a downloadable PDF document."""
    bundle = load_export_bundle(
        db,
        session_id=session_id,
        user_id=current_user.id,
        include_archived=include_archived,
    )
    filename, pdf_bytes = render_pdf_export(
        bundle,
        include_transcript=include_transcript,
    )
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
