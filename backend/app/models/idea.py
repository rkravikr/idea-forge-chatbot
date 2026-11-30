"""Idea ORM model."""

import uuid
from enum import StrEnum
from typing import TYPE_CHECKING

from sqlalchemy import JSON, CheckConstraint, ForeignKey, Integer, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.mixins import TimestampMixin, UUIDPrimaryKeyMixin, str_enum

if TYPE_CHECKING:
    from app.models.message import Message
    from app.models.session import BrainstormSession


class IdeaStatus(StrEnum):
    """Progression status of an extracted or refined idea."""

    RAW = "raw"
    REFINED = "refined"
    ACTIONABLE = "actionable"
    ARCHIVED = "archived"


class Idea(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Structured idea extracted from chat or created via refinement."""

    __tablename__ = "ideas"
    __table_args__ = (
        CheckConstraint(
            "priority IS NULL OR (priority >= 1 AND priority <= 5)",
            name="ck_ideas_priority_range",
        ),
    )

    session_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("sessions.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    message_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("messages.id", ondelete="SET NULL"),
        nullable=True,
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    category: Mapped[str | None] = mapped_column(String(100), nullable=True)
    tags: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    priority: Mapped[int | None] = mapped_column(Integer, nullable=True)
    status: Mapped[IdeaStatus] = mapped_column(
        str_enum(IdeaStatus, name="idea_status"),
        default=IdeaStatus.RAW,
        nullable=False,
    )
    parent_idea_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("ideas.id", ondelete="SET NULL"),
        nullable=True,
    )

    session: Mapped["BrainstormSession"] = relationship(
        "BrainstormSession",
        back_populates="ideas",
    )
    message: Mapped["Message | None"] = relationship(
        "Message",
        back_populates="ideas",
    )
    parent_idea: Mapped["Idea | None"] = relationship(
        "Idea",
        remote_side="Idea.id",
        back_populates="child_ideas",
    )
    child_ideas: Mapped[list["Idea"]] = relationship(
        "Idea",
        back_populates="parent_idea",
    )

    def __repr__(self) -> str:
        return f"<Idea id={self.id} title={self.title!r} status={self.status}>"
