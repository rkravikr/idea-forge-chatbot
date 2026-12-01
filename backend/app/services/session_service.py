"""Business logic and ownership-enforced CRUD helpers for brainstorming sessions."""

import uuid
from typing import Any

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.idea import Idea
from app.models.message import Message
from app.models.mixins import utc_now
from app.models.session import BrainstormSession, FrameworkType, SessionStatus
from app.models.template import Template
from app.schemas.session import SessionPublic
from app.services.ai_service import PaidModelBlockedError, is_free_model_id


def validate_session_model_choice(model: str) -> str:
    """Ensure session model selection is strictly `auto` or a free-tier identifier."""
    cleaned = model.strip()
    if not cleaned:
        return "auto"
    if cleaned != "auto" and not is_free_model_id(cleaned):
        raise PaidModelBlockedError(
            f"Blocked non-free model '{cleaned}'. Only 'auto', ':free' models, "
            "and 'openrouter/free' are permitted."
        )
    return cleaned


def get_owned_session(
    db: Session,
    *,
    session_id: uuid.UUID,
    user_id: uuid.UUID,
) -> BrainstormSession:
    """Load a BrainstormSession owned by user_id or raise HTTP 404."""
    session = db.scalar(
        select(BrainstormSession).where(
            BrainstormSession.id == session_id,
            BrainstormSession.user_id == user_id,
        )
    )
    if session is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found",
        )
    return session


def _get_session_counts(
    db: Session,
    session_ids: list[uuid.UUID],
) -> tuple[dict[uuid.UUID, int], dict[uuid.UUID, int]]:
    if not session_ids:
        return {}, {}

    msg_rows = db.execute(
        select(Message.session_id, func.count(Message.id))
        .where(Message.session_id.in_(session_ids))
        .group_by(Message.session_id)
    ).all()
    idea_rows = db.execute(
        select(Idea.session_id, func.count(Idea.id))
        .where(Idea.session_id.in_(session_ids))
        .group_by(Idea.session_id)
    ).all()

    msg_counts = {row[0]: int(row[1]) for row in msg_rows}
    idea_counts = {row[0]: int(row[1]) for row in idea_rows}
    return msg_counts, idea_counts


def serialize_session(
    db: Session,
    session: BrainstormSession,
    *,
    message_count: int | None = None,
    idea_count: int | None = None,
) -> SessionPublic:
    """Convert an ORM BrainstormSession to SessionPublic with message and idea counts."""
    if message_count is None or idea_count is None:
        msg_counts, idea_counts = _get_session_counts(db, [session.id])
        message_count = msg_counts.get(session.id, 0)
        idea_count = idea_counts.get(session.id, 0)

    return SessionPublic(
        id=session.id,
        user_id=session.user_id,
        title=session.title,
        framework=session.framework,
        template_id=session.template_id,
        status=session.status,
        model=session.model,
        settings=session.settings,
        message_count=message_count,
        idea_count=idea_count,
        created_at=session.created_at,
        updated_at=session.updated_at,
    )


def list_user_sessions(
    db: Session,
    *,
    user_id: uuid.UUID,
    status_filter: SessionStatus | None = None,
    search: str | None = None,
) -> list[SessionPublic]:
    """List sessions owned by user_id ordered most-recently-updated first."""
    stmt = select(BrainstormSession).where(BrainstormSession.user_id == user_id)

    if status_filter is not None:
        stmt = stmt.where(BrainstormSession.status == status_filter)

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(BrainstormSession.title.ilike(pattern))

    stmt = stmt.order_by(
        BrainstormSession.updated_at.desc(),
        BrainstormSession.created_at.desc(),
    )
    sessions = list(db.scalars(stmt).all())
    # Stable sort keeps newest-first order while prioritizing pinned sessions on top.
    sessions.sort(key=lambda s: not bool((s.settings or {}).get("pinned")))
    session_ids = [s.id for s in sessions]
    msg_counts, idea_counts = _get_session_counts(db, session_ids)

    return [
        serialize_session(
            db,
            session,
            message_count=msg_counts.get(session.id, 0),
            idea_count=idea_counts.get(session.id, 0),
        )
        for session in sessions
    ]


def create_user_session(
    db: Session,
    *,
    user_id: uuid.UUID,
    title: str,
    framework: FrameworkType,
    template_id: uuid.UUID | None,
    model: str,
    settings_dict: dict[str, Any],
) -> BrainstormSession:
    """Create a new BrainstormSession after validating free model & optional template."""
    validated_model = validate_session_model_choice(model)

    effective_framework = framework
    effective_settings = dict(settings_dict)

    if template_id is not None:
        template = db.scalar(select(Template).where(Template.id == template_id))
        if template is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Template not found",
            )
        if effective_framework == FrameworkType.FREEFORM:
            effective_framework = FrameworkType.TEMPLATE
        if "template_step" not in effective_settings and template.steps:
            effective_settings["template_step"] = template.steps[0].get("step", 1)

    if effective_framework == FrameworkType.SCAMPER:
        effective_settings.setdefault("scamper_step", "S")
    elif effective_framework == FrameworkType.SIX_HATS:
        effective_settings.setdefault("hat", "white")

    session = BrainstormSession(
        user_id=user_id,
        title=title,
        framework=effective_framework,
        template_id=template_id,
        status=SessionStatus.ACTIVE,
        model=validated_model,
        settings=effective_settings,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


def update_user_session(
    db: Session,
    *,
    session: BrainstormSession,
    title: str | None = None,
    framework: FrameworkType | None = None,
    session_status: SessionStatus | None = None,
    model: str | None = None,
    settings_patch: dict[str, Any] | None = None,
) -> BrainstormSession:
    """Apply partial updates to an owned BrainstormSession."""
    merged_settings = dict(session.settings or {})
    if title is not None:
        session.title = title
    if framework is not None:
        session.framework = framework
        if framework == FrameworkType.SCAMPER:
            merged_settings.setdefault("scamper_step", "S")
            merged_settings.pop("mode", None)
        elif framework == FrameworkType.SIX_HATS:
            merged_settings.setdefault("hat", "white")
            merged_settings.pop("mode", None)
        elif framework != FrameworkType.FREEFORM:
            merged_settings.pop("mode", None)
    if session_status is not None:
        session.status = session_status
    if model is not None:
        session.model = validate_session_model_choice(model)
    if settings_patch is not None:
        merged_settings.update(settings_patch)

    session.settings = merged_settings
    session.updated_at = utc_now()
    db.commit()
    db.refresh(session)
    return session


def delete_user_session(db: Session, *, session: BrainstormSession) -> None:
    """Delete an owned BrainstormSession and cascade-delete its messages and ideas."""
    db.delete(session)
    db.commit()
