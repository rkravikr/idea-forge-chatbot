"""Mind map graph builder, collision-free tree layout, and AI branch clustering."""

import json
import logging
import re
import uuid
from collections import defaultdict

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.idea import Idea, IdeaStatus
from app.models.mixins import utc_now
from app.models.session import BrainstormSession
from app.prompts.mindmap import build_mindmap_clustering_messages
from app.schemas.idea import IdeaPublic
from app.schemas.mindmap import (
    MindMapBranch,
    MindMapEdge,
    MindMapNode,
    MindMapNodeData,
    MindMapResponse,
)
from app.services.ai_service import (
    AIConfigurationError,
    complete_free_prompt,
    resolve_openrouter_api_key,
)
from app.services.session_service import get_owned_session, validate_session_model_choice

logger = logging.getLogger(__name__)

_CODE_FENCE_RE = re.compile(r"```(?:json)?\s*([\s\S]*?)```", re.IGNORECASE)
_X_STEP = 310.0
_Y_UNIT = 112.0


def _load_session_ideas(
    db: Session,
    *,
    session_id: uuid.UUID,
    include_archived: bool,
) -> list[Idea]:
    stmt = select(Idea).where(Idea.session_id == session_id)
    if not include_archived:
        stmt = stmt.where(Idea.status != IdeaStatus.ARCHIVED)
    stmt = stmt.order_by(
        Idea.priority.is_(None).asc(),
        Idea.priority.desc(),
        Idea.created_at.asc(),
    )
    return list(db.scalars(stmt).all())


def build_mindmap_from_ideas(
    *,
    session: BrainstormSession,
    ideas: list[Idea],
    topic_override: str | None = None,
    method: str = "structured",
    model: str | None = None,
) -> MindMapResponse:
    """Build deterministic hierarchical React Flow nodes/edges preserving parent-child lineage."""
    topic_label = (topic_override or session.title or "Brainstorm Topic").strip()
    topic_node_id = "topic-root"

    idea_map = {item.id: item for item in ideas}
    children_map: dict[uuid.UUID, list[Idea]] = defaultdict(list)
    root_ideas: list[Idea] = []

    for item in ideas:
        if (
            item.parent_idea_id
            and item.parent_idea_id in idea_map
            and item.parent_idea_id != item.id
        ):
            children_map[item.parent_idea_id].append(item)
        else:
            root_ideas.append(item)

    # Group root ideas into clean branch buckets preserving first-seen label casing.
    branch_labels: dict[str, str] = {}
    branch_roots: dict[str, list[Idea]] = defaultdict(list)
    for item in root_ideas:
        raw_cat = (item.category or "").strip() or "General"
        key = raw_cat.lower()
        if key not in branch_labels:
            branch_labels[key] = raw_cat
        branch_roots[key].append(item)

    # Sort branches: higher idea count first, then alphabetical.
    ordered_keys = sorted(
        branch_roots.keys(),
        key=lambda k: (-len(branch_roots[k]), branch_labels[k].lower()),
    )

    def _subtree_idea_list(root: Idea, seen: set[uuid.UUID]) -> list[Idea]:
        if root.id in seen:
            return []
        seen.add(root.id)
        collected = [root]
        for child in children_map.get(root.id, []):
            collected.extend(_subtree_idea_list(child, seen))
        return collected

    def _subtree_span(root: Idea, seen: set[uuid.UUID]) -> int:
        if root.id in seen:
            return 1
        next_seen = {*seen, root.id}
        children = [c for c in children_map.get(root.id, []) if c.id not in next_seen]
        if not children:
            return 1
        return max(1, sum(_subtree_span(c, next_seen) for c in children))

    nodes: list[MindMapNode] = []
    edges: list[MindMapEdge] = []
    branches_out: list[MindMapBranch] = []

    # Calculate total vertical span across all branches so the tree sits balanced around y=0.
    branch_spans: list[tuple[str, int]] = []
    total_units = 0
    for key in ordered_keys:
        roots = branch_roots[key]
        span = max(1, sum(_subtree_span(r, set()) for r in roots))
        branch_spans.append((key, span))
        total_units += span

    nodes.append(
        MindMapNode(
            id=topic_node_id,
            type="topicNode",
            position={"x": 0.0, "y": 0.0},
            data=MindMapNodeData(
                kind="topic",
                label=topic_label,
                category=session.framework.value,
                idea_count=len(ideas),
                child_count=len(ordered_keys),
            ),
        )
    )

    if not branch_spans:
        return MindMapResponse(
            session_id=session.id,
            topic=topic_label,
            framework=session.framework,
            total_ideas=0,
            method=method,  # type: ignore[arg-type]
            model=model,
            branches=[],
            nodes=nodes,
            edges=[],
        )

    def _place_idea_subtree(
        idea_obj: Idea,
        *,
        parent_node_id: str,
        edge_kind: str,
        depth: int,
        top_unit: float,
        placed_ids: set[uuid.UUID],
    ) -> float:
        if idea_obj.id in placed_ids:
            return 0.0
        placed_ids.add(idea_obj.id)

        span = float(_subtree_span(idea_obj, set()))
        center_unit = top_unit + span / 2.0
        node_id = f"idea-{idea_obj.id}"
        children = [c for c in children_map.get(idea_obj.id, []) if c.id not in placed_ids]

        nodes.append(
            MindMapNode(
                id=node_id,
                type="ideaNode",
                position={
                    "x": _X_STEP * depth,
                    "y": (center_unit - total_units / 2.0) * _Y_UNIT,
                },
                data=MindMapNodeData(
                    kind="idea",
                    label=idea_obj.title,
                    description=idea_obj.description,
                    category=idea_obj.category,
                    status=idea_obj.status,
                    priority=idea_obj.priority,
                    tags=list(idea_obj.tags or []),
                    idea_id=idea_obj.id,
                    parent_idea_id=idea_obj.parent_idea_id,
                    child_count=len(children),
                ),
            )
        )
        edges.append(
            MindMapEdge(
                id=f"e-{parent_node_id}-{node_id}",
                source=parent_node_id,
                target=node_id,
                kind=edge_kind,  # type: ignore[arg-type]
                animated=edge_kind == "idea-refinement",
            )
        )

        cursor = top_unit
        for child in children:
            child_span = _place_idea_subtree(
                child,
                parent_node_id=node_id,
                edge_kind="idea-refinement",
                depth=depth + 1,
                top_unit=cursor,
                placed_ids=placed_ids,
            )
            cursor += max(child_span, 1.0)
        return span

    global_cursor = 0.0
    placed_ids: set[uuid.UUID] = set()
    for branch_idx, (key, span) in enumerate(branch_spans, start=1):
        label = branch_labels[key]
        branch_id = f"branch-{branch_idx}"
        roots = branch_roots[key]

        branch_ideas: list[Idea] = []
        seen_for_branch: set[uuid.UUID] = set()
        for root in roots:
            branch_ideas.extend(_subtree_idea_list(root, seen_for_branch))

        branches_out.append(
            MindMapBranch(
                id=branch_id,
                label=label,
                ideas=[IdeaPublic.model_validate(i) for i in branch_ideas],
            )
        )

        branch_center = global_cursor + span / 2.0
        nodes.append(
            MindMapNode(
                id=branch_id,
                type="branchNode",
                position={
                    "x": _X_STEP,
                    "y": (branch_center - total_units / 2.0) * _Y_UNIT,
                },
                data=MindMapNodeData(
                    kind="branch",
                    label=label,
                    category=label,
                    idea_count=len(branch_ideas),
                    child_count=len(roots),
                ),
            )
        )
        edges.append(
            MindMapEdge(
                id=f"e-{topic_node_id}-{branch_id}",
                source=topic_node_id,
                target=branch_id,
                kind="topic-branch",
                animated=False,
            )
        )

        inner_cursor = global_cursor
        for root in roots:
            used = _place_idea_subtree(
                root,
                parent_node_id=branch_id,
                edge_kind="branch-idea",
                depth=2,
                top_unit=inner_cursor,
                placed_ids=placed_ids,
            )
            inner_cursor += max(used, 1.0)

        global_cursor += span

    return MindMapResponse(
        session_id=session.id,
        topic=topic_label,
        framework=session.framework,
        total_ideas=len(ideas),
        method=method,  # type: ignore[arg-type]
        model=model,
        branches=branches_out,
        nodes=nodes,
        edges=edges,
    )


def get_session_mindmap(
    db: Session,
    *,
    session_id: uuid.UUID,
    user_id: uuid.UUID,
    include_archived: bool = False,
) -> MindMapResponse:
    """Return the structured mind map graph for an owned session."""
    session = get_owned_session(db, session_id=session_id, user_id=user_id)
    ideas = _load_session_ideas(
        db,
        session_id=session.id,
        include_archived=include_archived,
    )
    return build_mindmap_from_ideas(session=session, ideas=ideas, method="structured")


def _parse_clustering_json(raw_text: str) -> tuple[str | None, dict[uuid.UUID, str]]:
    candidates: list[str] = []
    for match in _CODE_FENCE_RE.finditer(raw_text):
        if match.group(1).strip():
            candidates.append(match.group(1).strip())
    stripped = raw_text.strip()
    if stripped:
        candidates.append(stripped)
        first = stripped.find("{")
        last = stripped.rfind("}")
        if first != -1 and last > first:
            candidates.append(stripped[first : last + 1])

    for candidate in candidates:
        try:
            loaded = json.loads(candidate)
        except json.JSONDecodeError:
            continue
        if not isinstance(loaded, dict):
            continue
        raw_branches = loaded.get("branches")
        if not isinstance(raw_branches, list):
            continue

        topic = str(loaded.get("topic") or "").strip() or None
        assignments: dict[uuid.UUID, str] = {}
        for branch in raw_branches:
            if not isinstance(branch, dict):
                continue
            label = str(branch.get("label") or "").strip()[:100]
            idea_ids = branch.get("idea_ids")
            if not label or not isinstance(idea_ids, list):
                continue
            for raw_id in idea_ids:
                try:
                    parsed_uuid = uuid.UUID(str(raw_id).strip())
                except ValueError:
                    continue
                assignments.setdefault(parsed_uuid, label)
        if assignments:
            return topic, assignments

    return None, {}


async def generate_ai_mindmap(
    db: Session,
    *,
    session_id: uuid.UUID,
    user_id: uuid.UUID,
    model: str | None = None,
    include_archived: bool = False,
) -> MindMapResponse:
    """Cluster session ideas semantically using strictly free OpenRouter models."""
    session = get_owned_session(db, session_id=session_id, user_id=user_id)

    requested_model = model.strip() if model and model.strip() else None
    if requested_model:
        validate_session_model_choice(requested_model)

    if not resolve_openrouter_api_key():
        raise AIConfigurationError(
            "OPENROUTER_API_KEY is not configured. "
            "Add a free key in Account Creation, Settings, or .env."
        )

    ideas = _load_session_ideas(
        db,
        session_id=session.id,
        include_archived=include_archived,
    )
    if not ideas:
        return build_mindmap_from_ideas(session=session, ideas=[], method="structured")

    prompt_messages = build_mindmap_clustering_messages(
        session_title=session.title,
        ideas=ideas,
    )
    ai_raw, resolved_model, _ = await complete_free_prompt(
        messages=prompt_messages,
        requested_model=requested_model or session.model,
        task_type="general",
        temperature=0.25,
        max_tokens=1000,
    )

    ai_topic, assignments = _parse_clustering_json(ai_raw)
    if not assignments:
        return build_mindmap_from_ideas(
            session=session,
            ideas=ideas,
            method="structured",
            model=resolved_model,
        )

    changed = False
    for item in ideas:
        new_label = assignments.get(item.id)
        if new_label and item.category != new_label:
            item.category = new_label
            changed = True

    if changed:
        session.updated_at = utc_now()
        db.commit()
        for item in ideas:
            db.refresh(item)

    return build_mindmap_from_ideas(
        session=session,
        ideas=ideas,
        topic_override=ai_topic,
        method="ai",
        model=resolved_model,
    )
