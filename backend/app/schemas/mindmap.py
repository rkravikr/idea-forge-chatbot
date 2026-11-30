"""Pydantic schemas for mind map graph visualization and AI clustering."""

import uuid
from typing import Literal

from pydantic import BaseModel, Field

from app.models.idea import IdeaStatus
from app.models.session import FrameworkType
from app.schemas.idea import IdeaPublic


class MindMapNodeData(BaseModel):
    """Data payload embedded inside a React Flow mind map node."""

    kind: Literal["topic", "branch", "idea"]
    label: str
    description: str | None = None
    category: str | None = None
    status: IdeaStatus | None = None
    priority: int | None = None
    tags: list[str] = Field(default_factory=list)
    idea_id: uuid.UUID | None = None
    parent_idea_id: uuid.UUID | None = None
    child_count: int = 0
    idea_count: int = 0


class MindMapNode(BaseModel):
    """Serializable React Flow node descriptor."""

    id: str
    type: Literal["topicNode", "branchNode", "ideaNode"]
    position: dict[str, float]
    data: MindMapNodeData


class MindMapEdge(BaseModel):
    """Serializable edge connecting topic, branches, ideas, and child refinements."""

    id: str
    source: str
    target: str
    kind: Literal["topic-branch", "branch-idea", "idea-refinement"]
    animated: bool = False


class MindMapBranch(BaseModel):
    """Logical branch grouping returned alongside graph nodes/edges."""

    id: str
    label: str
    ideas: list[IdeaPublic]


class MindMapGenerateRequest(BaseModel):
    """Optional request body for AI-assisted semantic branch organization."""

    model: str | None = Field(default=None, max_length=120)
    include_archived: bool = False


class MindMapResponse(BaseModel):
    """Complete mind map payload consumed by React Flow."""

    session_id: uuid.UUID
    topic: str
    framework: FrameworkType
    total_ideas: int
    method: Literal["structured", "ai"]
    model: str | None = None
    branches: list[MindMapBranch]
    nodes: list[MindMapNode]
    edges: list[MindMapEdge]
