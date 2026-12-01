"""Chat streaming (SSE) and persisted session message history routes."""

import json
import logging
import re
import uuid
from collections.abc import AsyncIterator
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models.message import Message, MessageRole
from app.models.mixins import utc_now
from app.models.session import BrainstormSession, FrameworkType, SessionStatus
from app.models.template import Template
from app.models.user import User
from app.prompts.scamper import get_scamper_step
from app.prompts.sixhats import get_thinking_hat
from app.schemas.chat import ChatStreamRequest, MessagePublic, SessionMessagesResponse
from app.schemas.idea import ChatRefineRequest, ChatRefineResponse, IdeaPublic
from app.schemas.template import TemplateStepSchema
from app.services.ai_service import (
    AIConfigurationError,
    AIUpstreamError,
    PaidModelBlockedError,
    build_free_candidate_chain,
    fetch_free_models,
    generate_session_title,
    stream_free_completion,
)
from app.services.brainstorm_service import build_brainstorm_plan
from app.services.idea_service import refine_ideas
from app.services.session_service import get_owned_session
from app.utils.dependencies import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(tags=["chat"])


_PLACEHOLDER_SESSION_TITLES = frozenset(
    {
        "new conversation",
        "new brainstorm",
        "untitled brainstorm",
        "brainstorming session",
        "freeform brainstorm",
        "scamper brainstorm",
        "six thinking hats",
        "idea shower session",
    }
)

_FILLER_PREFIX_PATTERNS = (
    re.compile(
        r"^(?:hey|hi|hello|yo|please|pls|can you|could you|would you|will you)\b[\s,:-]*",
        re.IGNORECASE,
    ),
    re.compile(
        r"^(?:help me(?: with)?|i need(?: help with)?|i want(?: to)?|"
        r"give me|suggest|generate|brainstorm(?: about| for)?|"
        r"let's(?: talk about)?|lets)\b[\s,:-]*",
        re.IGNORECASE,
    ),
    re.compile(
        r"^(?:an?|some|the)?\s*(?:ideas?|brainstorming|topics?|suggestions?)"
        r"\s+(?:for|about|on)\b[\s,:-]*",
        re.IGNORECASE,
    ),
    re.compile(r"^(?:my|an?|the)\s+", re.IGNORECASE),
)

_SMALL_TITLE_WORDS = frozenset(
    {"a", "an", "and", "as", "at", "by", "for", "in", "of", "on", "or", "the", "to", "with"}
)

_ACRONYM_MAP = {
    "ai": "AI",
    "api": "API",
    "apis": "APIs",
    "b2b": "B2B",
    "b2c": "B2C",
    "cli": "CLI",
    "css": "CSS",
    "db": "DB",
    "fastapi": "FastAPI",
    "html": "HTML",
    "ios": "iOS",
    "js": "JS",
    "json": "JSON",
    "llm": "LLM",
    "llms": "LLMs",
    "ml": "ML",
    "mvp": "MVP",
    "nextjs": "Next.js",
    "pdf": "PDF",
    "saas": "SaaS",
    "seo": "SEO",
    "sql": "SQL",
    "sqlite": "SQLite",
    "sse": "SSE",
    "ts": "TS",
    "ui": "UI",
    "ux": "UX",
}


def _format_title_word(word: str, *, is_first: bool) -> str:
    lower = word.lower()
    if lower in _ACRONYM_MAP:
        return _ACRONYM_MAP[lower]
    if "-" in word:
        parts = [
            _format_title_word(part, is_first=(is_first and idx == 0))
            for idx, part in enumerate(word.split("-"))
        ]
        return "-".join(parts)
    if not is_first and lower in _SMALL_TITLE_WORDS:
        return lower
    if any(ch.isupper() for ch in word[1:]):
        return word
    return word[:1].upper() + word[1:].lower()


def _derive_session_title(message: str) -> str:
    single_line = " ".join(message.strip().split())
    if not single_line:
        return "New Conversation"

    topic = single_line.strip(" \"'`")
    for _ in range(4):
        updated = topic
        for pattern in _FILLER_PREFIX_PATTERNS:
            updated = pattern.sub("", updated, count=1).strip(" ,:-")
        if updated == topic:
            break
        topic = updated

    candidate = topic or single_line
    candidate = candidate.rstrip(".?!:; ")
    words = candidate.split()[:6]
    if not words:
        words = single_line.split()[:6]

    while len(words) > 2 and words[-1].lower() in _SMALL_TITLE_WORDS:
        words.pop()

    formatted = " ".join(
        _format_title_word(word, is_first=(idx == 0))
        for idx, word in enumerate(words)
    )
    if len(formatted) <= 56:
        return formatted
    return f"{formatted[:53].rstrip()}..."


def _format_sse(event: str, data: dict[str, Any]) -> str:
    return f"event: {event}\ndata: {json.dumps(data)}\n\n"


@router.get("/api/sessions/{session_id}/messages", response_model=SessionMessagesResponse)
def get_session_messages(
    session_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> SessionMessagesResponse:
    """Return ordered messages for a session owned by the authenticated user."""
    session = get_owned_session(db, session_id=session_id, user_id=current_user.id)
    messages = db.scalars(
        select(Message)
        .where(Message.session_id == session.id)
        .order_by(Message.order_index.asc(), Message.created_at.asc())
    ).all()

    template: Template | None = None
    if session.template_id is not None:
        template = db.scalar(select(Template).where(Template.id == session.template_id))

    template_steps = (
        [TemplateStepSchema.model_validate(step) for step in template.steps]
        if template and template.steps
        else None
    )

    return SessionMessagesResponse(
        session_id=session.id,
        title=session.title,
        framework=session.framework,
        template_id=session.template_id,
        template_name=template.name if template else None,
        template_steps=template_steps,
        settings=session.settings or {},
        model=session.model,
        messages=[MessagePublic.model_validate(msg) for msg in messages],
    )


@router.post("/api/chat/stream")
async def stream_chat(
    payload: ChatStreamRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> StreamingResponse:
    """Persist user prompt, stream OpenRouter free-model response via SSE, and save reply."""
    if not settings.OPENROUTER_API_KEY.strip():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="OPENROUTER_API_KEY is not configured. Add a free OpenRouter key to .env.",
        )

    requested_model = payload.model.strip() if payload.model else None
    catalog, _ = await fetch_free_models()
    try:
        build_free_candidate_chain(requested_model, catalog)
    except PaidModelBlockedError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    selected_template: Template | None = None
    should_auto_title = False
    if payload.session_id is not None:
        session = get_owned_session(
            db,
            session_id=payload.session_id,
            user_id=current_user.id,
        )
        prior_msg_count = db.scalar(
            select(func.count(Message.id)).where(Message.session_id == session.id)
        )
        if (prior_msg_count or 0) == 0 and (
            session.title.strip().lower() in _PLACEHOLDER_SESSION_TITLES
        ):
            session.title = _derive_session_title(payload.message)
            should_auto_title = True
        updated_settings = dict(session.settings or {})
        if requested_model:
            session.model = requested_model
        if payload.framework is not None:
            session.framework = payload.framework
            if payload.framework != FrameworkType.FREEFORM:
                updated_settings.pop("mode", None)
        if payload.mode is not None:
            if payload.mode.strip().lower() == "shower":
                session.framework = FrameworkType.FREEFORM
                updated_settings["mode"] = "shower"
            else:
                updated_settings.pop("mode", None)
        if payload.template_step is not None:
            updated_settings["template_step"] = payload.template_step
        if payload.framework_step is not None:
            if session.framework == FrameworkType.SCAMPER:
                updated_settings["scamper_step"] = get_scamper_step(payload.framework_step).key
            elif session.framework == FrameworkType.SIX_HATS:
                updated_settings["hat"] = get_thinking_hat(str(payload.framework_step)).id
        if session.framework == FrameworkType.SCAMPER:
            updated_settings.setdefault("scamper_step", "S")
        elif session.framework == FrameworkType.SIX_HATS:
            updated_settings.setdefault("hat", "white")
        session.settings = updated_settings

        if session.template_id is not None:
            selected_template = db.scalar(
                select(Template).where(Template.id == session.template_id)
            )
    else:
        session_framework = payload.framework or FrameworkType.FREEFORM
        session_settings: dict[str, Any] = {}
        if payload.temperature is not None:
            session_settings["temperature"] = payload.temperature

        if payload.template_id is not None:
            selected_template = db.scalar(
                select(Template).where(Template.id == payload.template_id)
            )
            if selected_template is None:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Template not found",
                )
            session_framework = FrameworkType.TEMPLATE
            if payload.template_step is not None:
                session_settings["template_step"] = payload.template_step
            elif selected_template.steps:
                session_settings["template_step"] = selected_template.steps[0].get("step", 1)
        elif payload.mode and payload.mode.strip().lower() == "shower":
            session_framework = FrameworkType.FREEFORM
            session_settings["mode"] = "shower"
        elif session_framework == FrameworkType.SCAMPER:
            session_settings["scamper_step"] = get_scamper_step(payload.framework_step).key
        elif session_framework == FrameworkType.SIX_HATS:
            hat_ref = str(payload.framework_step) if payload.framework_step is not None else None
            session_settings["hat"] = get_thinking_hat(hat_ref).id

        session = BrainstormSession(
            user_id=current_user.id,
            title=_derive_session_title(payload.message),
            framework=session_framework,
            template_id=selected_template.id if selected_template else None,
            status=SessionStatus.ACTIVE,
            model=requested_model or settings.DEFAULT_MODEL,
            settings=session_settings,
        )
        should_auto_title = True
        db.add(session)
        db.flush()

    max_order = db.scalar(
        select(func.coalesce(func.max(Message.order_index), 0)).where(
            Message.session_id == session.id
        )
    )
    user_order = int(max_order or 0) + 1
    user_msg = Message(
        session_id=session.id,
        role=MessageRole.USER,
        content=payload.message,
        extra_metadata={"requested_model": session.model},
        order_index=user_order,
    )
    db.add(user_msg)
    session.updated_at = utc_now()
    db.commit()
    db.refresh(session)
    db.refresh(user_msg)

    history = db.scalars(
        select(Message)
        .where(Message.session_id == session.id)
        .order_by(Message.order_index.asc(), Message.created_at.asc())
    ).all()
    recent_history = history[-30:]

    plan = build_brainstorm_plan(
        session=session,
        template=selected_template,
        framework_override=payload.framework,
        framework_step_override=payload.framework_step,
        template_step_override=payload.template_step,
        mode_override=payload.mode,
        temperature_override=payload.temperature,
    )

    ai_messages: list[dict[str, str]] = [
        {
            "role": "system",
            "content": plan.system_prompt,
        }
    ]
    for msg in recent_history:
        ai_messages.append({"role": msg.role.value, "content": msg.content})

    session_id_str = str(session.id)
    user_msg_id_str = str(user_msg.id)
    model_to_use = requested_model or session.model

    async def event_generator() -> AsyncIterator[str]:
        yield _format_sse(
            "meta",
            {
                "session_id": session_id_str,
                "session_title": session.title,
                "user_message_id": user_msg_id_str,
                "model": model_to_use,
                "fallback_used": False,
            },
        )

        chunks: list[str] = []
        resolved_model = model_to_use
        fallback_used = False

        try:
            async for event in stream_free_completion(
                messages=ai_messages,
                requested_model=model_to_use,
                task_type=plan.task_type,
                temperature=plan.temperature,
            ):
                if event["type"] == "meta":
                    resolved_model = event["model"]
                    fallback_used = bool(event.get("fallback_used", False))
                    yield _format_sse(
                        "meta",
                        {
                            "session_id": session_id_str,
                            "session_title": session.title,
                            "user_message_id": user_msg_id_str,
                            "model": resolved_model,
                            "fallback_used": fallback_used,
                        },
                    )
                elif event["type"] == "token":
                    delta = event["content"]
                    chunks.append(delta)
                    yield _format_sse("token", {"content": delta})

            assistant_text = "".join(chunks).strip()
            if not assistant_text:
                yield _format_sse(
                    "error",
                    {"detail": "AI returned an empty response. Please try again."},
                )
                return

            assistant_msg = Message(
                session_id=session.id,
                role=MessageRole.ASSISTANT,
                content=assistant_text,
                extra_metadata={
                    **plan.metadata,
                    "model": resolved_model,
                    "fallback_used": fallback_used,
                },
                order_index=user_order + 1,
            )
            db.add(assistant_msg)

            if should_auto_title:
                ai_title = await generate_session_title(
                    user_message=payload.message,
                    assistant_reply=assistant_text,
                    requested_model=resolved_model,
                )
                if ai_title:
                    session.title = ai_title

            session.updated_at = utc_now()
            db.commit()
            db.refresh(assistant_msg)
            db.refresh(session)

            yield _format_sse(
                "done",
                {
                    "session_id": session_id_str,
                    "session_title": session.title,
                    "user_message_id": user_msg_id_str,
                    "assistant_message_id": str(assistant_msg.id),
                    "model": resolved_model,
                    "fallback_used": fallback_used,
                },
            )
        except (PaidModelBlockedError, AIConfigurationError, AIUpstreamError) as exc:
            logger.warning("Chat stream failed for session %s: %s", session_id_str, exc)
            yield _format_sse("error", {"detail": str(exc)})
        except Exception as exc:
            logger.exception("Unexpected error during chat stream for session %s", session_id_str)
            yield _format_sse(
                "error",
                {"detail": f"Unexpected streaming error: {exc}"},
            )

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.post("/api/chat/refine", response_model=ChatRefineResponse)
async def refine_idea_cards(
    payload: ChatRefineRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ChatRefineResponse:
    """Apply Expand, Combine, Challenge, or Reframe to owned idea card(s)."""
    try:
        (
            session,
            assistant_msg,
            created_child,
            analysis,
            resolved_model,
            fallback_used,
            parent_ids,
        ) = await refine_ideas(
            db,
            user_id=current_user.id,
            action=payload.action,
            idea_ids=payload.idea_ids,
            instructions=payload.instructions,
            model=payload.model,
            create_child_card=payload.create_child_card,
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

    return ChatRefineResponse(
        action=payload.action,
        session_id=session.id,
        model=resolved_model,
        fallback_used=fallback_used,
        analysis=analysis,
        message_id=assistant_msg.id,
        refined_idea=IdeaPublic.model_validate(created_child) if created_child else None,
        parent_idea_ids=parent_ids,
    )

