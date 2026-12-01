"""Business logic for session ideas CRUD and hybrid AI/heuristic extraction."""

import json
import logging
import re
import uuid
from typing import Any

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.idea import Idea, IdeaStatus
from app.models.message import Message, MessageRole
from app.models.mixins import utc_now
from app.models.session import BrainstormSession
from app.prompts.extraction import build_idea_extraction_messages
from app.prompts.refinement import (
    RefinementAction,
    build_refinement_messages,
    get_refinement_spec,
)
from app.schemas.idea import IdeaCreate, IdeaUpdate, _clean_tags
from app.services.ai_service import (
    AIConfigurationError,
    AIUpstreamError,
    complete_free_prompt,
    resolve_openrouter_api_key,
)
from app.services.session_service import get_owned_session, validate_session_model_choice

logger = logging.getLogger(__name__)

_CODE_FENCE_RE = re.compile(r"```(?:json)?\s*([\s\S]*?)```", re.IGNORECASE)
_BOLD_LIST_ITEM_RE = re.compile(
    r"^\s*(?:[-*]|\d+[.)])\s+\*\*([^*]+?)\*\*\s*(?:[:—–-]\s*(.+))?$"
)
_HEADING_ITEM_RE = re.compile(r"^\s*#{2,4}\s+(?:\d+[.)]\s*)?(.+?)\s*$")
_SKIP_HEADINGS = {
    "next steps",
    "questions",
    "open questions",
    "summary",
    "key takeaways",
    "conclusion",
}


def get_owned_idea(
    db: Session,
    *,
    idea_id: uuid.UUID,
    user_id: uuid.UUID,
) -> Idea:
    """Load an Idea belonging to a session owned by user_id, or raise HTTP 404."""
    idea = db.scalar(
        select(Idea)
        .join(BrainstormSession, Idea.session_id == BrainstormSession.id)
        .where(
            Idea.id == idea_id,
            BrainstormSession.user_id == user_id,
        )
    )
    if idea is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Idea not found",
        )
    return idea


def list_session_ideas(
    db: Session,
    *,
    session_id: uuid.UUID,
    user_id: uuid.UUID,
    status_filter: IdeaStatus | None = None,
    category: str | None = None,
    search: str | None = None,
) -> list[Idea]:
    """List ideas for an owned session filtered by status, category, or search text."""
    get_owned_session(db, session_id=session_id, user_id=user_id)
    stmt = select(Idea).where(Idea.session_id == session_id)

    if status_filter is not None:
        stmt = stmt.where(Idea.status == status_filter)
    if category and category.strip():
        stmt = stmt.where(func.lower(Idea.category) == category.strip().lower())
    if search and search.strip():
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(
            Idea.title.ilike(pattern) | Idea.description.ilike(pattern)
        )

    stmt = stmt.order_by(
        Idea.priority.is_(None).asc(),
        Idea.priority.desc(),
        Idea.created_at.desc(),
    )
    return list(db.scalars(stmt).all())


def create_session_idea(
    db: Session,
    *,
    session_id: uuid.UUID,
    user_id: uuid.UUID,
    payload: IdeaCreate,
) -> Idea:
    """Create a manual idea card attached to an owned session."""
    session = get_owned_session(db, session_id=session_id, user_id=user_id)

    if payload.message_id is not None:
        msg = db.scalar(
            select(Message).where(
                Message.id == payload.message_id,
                Message.session_id == session.id,
            )
        )
        if msg is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Referenced message not found in session",
            )

    if payload.parent_idea_id is not None:
        parent = db.scalar(
            select(Idea).where(
                Idea.id == payload.parent_idea_id,
                Idea.session_id == session.id,
            )
        )
        if parent is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Parent idea not found in session",
            )

    idea = Idea(
        session_id=session.id,
        message_id=payload.message_id,
        title=payload.title,
        description=payload.description,
        category=payload.category,
        tags=payload.tags,
        priority=payload.priority,
        status=payload.status,
        parent_idea_id=payload.parent_idea_id,
    )
    db.add(idea)
    session.updated_at = utc_now()
    db.commit()
    db.refresh(idea)
    return idea


def update_user_idea(
    db: Session,
    *,
    idea: Idea,
    payload: IdeaUpdate,
) -> Idea:
    """Update fields on an owned idea card using explicit field-set semantics."""
    fields = payload.model_fields_set
    if "title" in fields and payload.title is not None:
        idea.title = payload.title
    if "description" in fields:
        idea.description = payload.description
    if "category" in fields:
        idea.category = payload.category
    if "tags" in fields and payload.tags is not None:
        idea.tags = payload.tags
    if "priority" in fields:
        idea.priority = payload.priority
    if "status" in fields and payload.status is not None:
        idea.status = payload.status

    idea.updated_at = utc_now()
    if idea.session is not None:
        idea.session.updated_at = utc_now()
    db.commit()
    db.refresh(idea)
    return idea


def delete_user_idea(db: Session, *, idea: Idea) -> None:
    """Delete an owned idea card."""
    if idea.session is not None:
        idea.session.updated_at = utc_now()
    db.delete(idea)
    db.commit()


def _normalize_extracted_item(raw: dict[str, Any]) -> dict[str, Any] | None:
    title = str(raw.get("title") or "").strip().strip("*#:")
    if not title or title.endswith("?"):
        return None
    title = title[:255]

    raw_desc = raw.get("description")
    description = str(raw_desc).strip()[:4000] if isinstance(raw_desc, str) else None
    if description == "":
        description = None

    raw_cat = raw.get("category")
    category = str(raw_cat).strip()[:100] if isinstance(raw_cat, str) else None
    if category == "":
        category = None

    raw_tags = raw.get("tags")
    tags = _clean_tags(raw_tags) if isinstance(raw_tags, list) else []

    raw_prio = raw.get("priority")
    priority: int | None = None
    if isinstance(raw_prio, int) and 1 <= raw_prio <= 5:
        priority = raw_prio
    elif isinstance(raw_prio, str) and raw_prio.strip().isdigit():
        val = int(raw_prio.strip())
        if 1 <= val <= 5:
            priority = val

    return {
        "title": title,
        "description": description,
        "category": category,
        "tags": tags,
        "priority": priority,
    }


def _decode_json_candidates(raw_text: str) -> list[dict[str, Any]]:
    candidates: list[str] = []
    for match in _CODE_FENCE_RE.finditer(raw_text):
        snippet = match.group(1).strip()
        if snippet:
            candidates.append(snippet)

    stripped = raw_text.strip()
    if stripped:
        candidates.append(stripped)
        first_brace = stripped.find("{")
        last_brace = stripped.rfind("}")
        if first_brace != -1 and last_brace > first_brace:
            candidates.append(stripped[first_brace : last_brace + 1])
        first_bracket = stripped.find("[")
        last_bracket = stripped.rfind("]")
        if first_bracket != -1 and last_bracket > first_bracket:
            candidates.append(stripped[first_bracket : last_bracket + 1])

    for candidate in candidates:
        try:
            loaded = json.loads(candidate)
        except json.JSONDecodeError:
            continue

        raw_items: Any = None
        if isinstance(loaded, dict) and isinstance(loaded.get("ideas"), list):
            raw_items = loaded["ideas"]
        elif isinstance(loaded, dict) and "title" in loaded:
            raw_items = [loaded]
        elif isinstance(loaded, list):
            raw_items = loaded

        if isinstance(raw_items, list):
            parsed: list[dict[str, Any]] = []
            for entry in raw_items:
                if isinstance(entry, dict):
                    normalized = _normalize_extracted_item(entry)
                    if normalized is not None:
                        parsed.append(normalized)
            if parsed:
                return parsed
    return []


def parse_ideas_from_raw_output(
    raw_text: str,
    *,
    max_ideas: int = 8,
) -> list[dict[str, Any]]:
    """Extract normalized idea dicts from JSON output (fenced or plain)."""
    return _decode_json_candidates(raw_text)[:max_ideas]


def parse_ideas_heuristic(
    source_text: str,
    *,
    default_category: str | None = None,
    max_ideas: int = 8,
) -> list[dict[str, Any]]:
    """Deterministically extract structured ideas from JSON or markdown lists."""
    json_items = parse_ideas_from_raw_output(source_text, max_ideas=max_ideas)
    if json_items:
        for item in json_items:
            if not item["category"] and default_category:
                item["category"] = default_category
        return json_items

    results: list[dict[str, Any]] = []
    lines = source_text.splitlines()
    idx = 0

    while idx < len(lines) and len(results) < max_ideas:
        line = lines[idx].strip()
        bold_match = _BOLD_LIST_ITEM_RE.match(line)
        if bold_match:
            raw_title = bold_match.group(1).strip()
            inline_desc = (bold_match.group(2) or "").strip()
            extra_desc: list[str] = [inline_desc] if inline_desc else []
            lookahead = idx + 1
            while lookahead < len(lines):
                next_line = lines[lookahead].strip()
                if (
                    not next_line
                    or _BOLD_LIST_ITEM_RE.match(next_line)
                    or _HEADING_ITEM_RE.match(next_line)
                ):
                    break
                extra_desc.append(next_line)
                lookahead += 1

            normalized = _normalize_extracted_item(
                {
                    "title": raw_title,
                    "description": " ".join(extra_desc).strip() or None,
                    "category": default_category,
                    "tags": [default_category.lower()] if default_category else [],
                }
            )
            if normalized is not None:
                results.append(normalized)
            idx = lookahead
            continue

        heading_match = _HEADING_ITEM_RE.match(line)
        if heading_match:
            heading_title = heading_match.group(1).strip().strip("*:")
            if heading_title.lower() not in _SKIP_HEADINGS and not heading_title.endswith("?"):
                desc_lines: list[str] = []
                lookahead = idx + 1
                while lookahead < len(lines):
                    next_line = lines[lookahead].strip()
                    if not next_line:
                        if desc_lines:
                            break
                        lookahead += 1
                        continue
                    if _HEADING_ITEM_RE.match(next_line) or _BOLD_LIST_ITEM_RE.match(next_line):
                        break
                    desc_lines.append(next_line)
                    lookahead += 1

                if desc_lines:
                    normalized = _normalize_extracted_item(
                        {
                            "title": heading_title,
                            "description": " ".join(desc_lines).strip(),
                            "category": default_category,
                            "tags": [default_category.lower()] if default_category else [],
                        }
                    )
                    if normalized is not None:
                        results.append(normalized)
                idx = lookahead
                continue

        idx += 1

    return results


async def extract_ideas_for_session(
    db: Session,
    *,
    session_id: uuid.UUID,
    user_id: uuid.UUID,
    message_id: uuid.UUID | None = None,
    text: str | None = None,
    model: str | None = None,
    max_ideas: int = 8,
) -> tuple[list[Idea], int, str, str | None]:
    """Extract and deduplicate structured ideas from session chat content."""
    session = get_owned_session(db, session_id=session_id, user_id=user_id)

    validated_model: str | None = None
    if model and model.strip():
        validated_model = validate_session_model_choice(model)

    source_message_id: uuid.UUID | None = message_id
    source_text = text.strip() if text and text.strip() else ""

    if message_id is not None:
        target_msg = db.scalar(
            select(Message).where(
                Message.id == message_id,
                Message.session_id == session.id,
            )
        )
        if target_msg is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Message not found in session",
            )
        if not source_text:
            source_text = target_msg.content.strip()

    if not source_text:
        recent_assistant_msgs = list(
            db.scalars(
                select(Message)
                .where(
                    Message.session_id == session.id,
                    Message.role == MessageRole.ASSISTANT,
                )
                .order_by(Message.order_index.desc(), Message.created_at.desc())
                .limit(4)
            ).all()
        )
        if not recent_assistant_msgs:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No assistant messages found in this session to extract ideas from.",
            )
        recent_assistant_msgs.reverse()
        source_message_id = recent_assistant_msgs[-1].id
        source_text = "\n\n---\n\n".join(
            m.content.strip() for m in recent_assistant_msgs if m.content.strip()
        )

    if not source_text:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No brainstorming text available for idea extraction.",
        )

    default_category = session.framework.value.upper() if session.framework else "General"
    candidates = parse_ideas_from_raw_output(source_text, max_ideas=max_ideas)
    method = "heuristic"
    resolved_model: str | None = None

    if not candidates and resolve_openrouter_api_key():
        try:
            prompt_messages = build_idea_extraction_messages(
                source_text=source_text,
                session_title=session.title,
                max_ideas=max_ideas,
            )
            ai_raw, resolved_model, _ = await complete_free_prompt(
                messages=prompt_messages,
                requested_model=validated_model or session.model,
                task_type="general",
                temperature=0.2,
            )
            candidates = parse_ideas_from_raw_output(ai_raw, max_ideas=max_ideas)
            if candidates:
                method = "ai"
            else:
                candidates = parse_ideas_heuristic(
                    source_text,
                    default_category=default_category,
                    max_ideas=max_ideas,
                )
                method = "hybrid"
        except (AIConfigurationError, AIUpstreamError) as exc:
            logger.info("Falling back to heuristic idea extraction: %s", exc)
            candidates = parse_ideas_heuristic(
                source_text,
                default_category=default_category,
                max_ideas=max_ideas,
            )
            method = "heuristic"
    elif not candidates:
        candidates = parse_ideas_heuristic(
            source_text,
            default_category=default_category,
            max_ideas=max_ideas,
        )
        method = "heuristic"

    existing_titles = {
        title.strip().lower()
        for title in db.scalars(select(Idea.title).where(Idea.session_id == session.id)).all()
        if isinstance(title, str)
    }

    created_ideas: list[Idea] = []
    skipped_duplicates = 0

    for item in candidates:
        norm_title = item["title"].strip().lower()
        if norm_title in existing_titles:
            skipped_duplicates += 1
            continue
        existing_titles.add(norm_title)

        idea = Idea(
            session_id=session.id,
            message_id=source_message_id,
            title=item["title"],
            description=item["description"],
            category=item["category"] or default_category,
            tags=item["tags"],
            priority=item["priority"],
            status=IdeaStatus.RAW,
        )
        db.add(idea)
        created_ideas.append(idea)

    if created_ideas:
        session.updated_at = utc_now()
        db.commit()
        for idea in created_ideas:
            db.refresh(idea)

    return created_ideas, skipped_duplicates, method, resolved_model


def strip_json_code_fences(raw_text: str) -> str:
    """Remove fenced JSON blocks containing idea payloads while preserving markdown."""

    def _replace(match: re.Match[str]) -> str:
        snippet = match.group(1).strip()
        if not snippet:
            return ""
        try:
            loaded = json.loads(snippet)
            if isinstance(loaded, dict) and ("title" in loaded or "ideas" in loaded):
                return ""
            if isinstance(loaded, list):
                return ""
        except json.JSONDecodeError:
            pass
        return match.group(0)

    cleaned = _CODE_FENCE_RE.sub(_replace, raw_text).strip()
    return cleaned or raw_text.strip()


async def refine_ideas(
    db: Session,
    *,
    user_id: uuid.UUID,
    action: RefinementAction,
    idea_ids: list[uuid.UUID],
    instructions: str | None = None,
    model: str | None = None,
    create_child_card: bool = True,
) -> tuple[
    BrainstormSession,
    Message,
    Idea | None,
    str,
    str,
    bool,
    list[uuid.UUID],
]:
    """Run AI refinement on 1+ owned ideas, persist chat messages, and link a child card."""
    unique_ids: list[uuid.UUID] = []
    seen_ids: set[uuid.UUID] = set()
    for raw_id in idea_ids:
        if raw_id not in seen_ids:
            seen_ids.add(raw_id)
            unique_ids.append(raw_id)

    if action == "combine" and len(unique_ids) < 2:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Combine requires at least 2 distinct ideas.",
        )

    ideas = [get_owned_idea(db, idea_id=item_id, user_id=user_id) for item_id in unique_ids]
    session_ids = {item.session_id for item in ideas}
    if len(session_ids) != 1:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="All selected ideas must belong to the same brainstorming session.",
        )

    session = get_owned_session(db, session_id=ideas[0].session_id, user_id=user_id)

    requested_model = model.strip() if model and model.strip() else None
    if requested_model:
        validate_session_model_choice(requested_model)

    if not resolve_openrouter_api_key():
        raise AIConfigurationError(
            "OPENROUTER_API_KEY is not configured. "
            "Add a free key in Account Creation, Settings, or .env."
        )

    spec = get_refinement_spec(action)
    prompt_messages = build_refinement_messages(
        action=action,
        ideas=ideas,
        session_title=session.title,
        instructions=instructions,
    )

    ai_raw, resolved_model, fallback_used = await complete_free_prompt(
        messages=prompt_messages,
        requested_model=requested_model or session.model,
        task_type=spec.task_type,
        temperature=spec.temperature,
        max_tokens=1400,
    )

    parsed_cards = parse_ideas_from_raw_output(ai_raw, max_ideas=1)
    analysis = strip_json_code_fences(ai_raw)

    max_order = db.scalar(
        select(func.coalesce(func.max(Message.order_index), 0)).where(
            Message.session_id == session.id
        )
    )
    next_order = int(max_order or 0) + 1
    titles_summary = " + ".join(item.title for item in ideas)
    user_summary = f"[{action.upper()}] {titles_summary}"
    if instructions and instructions.strip():
        user_summary = f"{user_summary} — {instructions.strip()}"

    meta_base: dict[str, Any] = {
        "refinement_action": action,
        "idea_ids": [str(item.id) for item in ideas],
    }
    user_msg = Message(
        session_id=session.id,
        role=MessageRole.USER,
        content=user_summary,
        extra_metadata={**meta_base, "requested_model": requested_model or session.model},
        order_index=next_order,
    )
    assistant_msg = Message(
        session_id=session.id,
        role=MessageRole.ASSISTANT,
        content=analysis,
        extra_metadata={
            **meta_base,
            "model": resolved_model,
            "fallback_used": fallback_used,
            "temperature": spec.temperature,
        },
        order_index=next_order + 1,
    )
    db.add(user_msg)
    db.add(assistant_msg)
    db.flush()

    created_child: Idea | None = None
    if create_child_card:
        primary_idea = ideas[0]
        if parsed_cards:
            card_data = parsed_cards[0]
            child_title = card_data["title"]
            child_desc = card_data["description"] or analysis[:600]
            child_category = card_data["category"] or primary_idea.category
            child_tags = _clean_tags([*card_data["tags"], action])
            child_priority = card_data["priority"] or primary_idea.priority
        else:
            fallback_prefix = spec.label
            raw_title = (
                f"{fallback_prefix}: {primary_idea.title}"
                if action != "combine"
                else f"Hybrid: {' + '.join(item.title for item in ideas[:2])}"
            )
            child_title = raw_title[:255]
            child_desc = analysis[:1200]
            child_category = primary_idea.category
            merged_tags = [tag for item in ideas for tag in item.tags]
            child_tags = _clean_tags([*merged_tags, action])
            child_priority = primary_idea.priority

        created_child = Idea(
            session_id=session.id,
            message_id=assistant_msg.id,
            title=child_title,
            description=child_desc,
            category=child_category,
            tags=child_tags,
            priority=child_priority,
            status=IdeaStatus.REFINED,
            parent_idea_id=primary_idea.id,
        )
        db.add(created_child)

    session.updated_at = utc_now()
    db.commit()
    db.refresh(assistant_msg)
    if created_child is not None:
        db.refresh(created_child)

    return (
        session,
        assistant_msg,
        created_child,
        analysis,
        resolved_model,
        fallback_used,
        unique_ids,
    )

