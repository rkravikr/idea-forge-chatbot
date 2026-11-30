"""Brainstorming session ORM model."""

import uuid
from enum import StrEnum
from typing import TYPE_CHECKING, Any

from sqlalchemy import JSON, ForeignKey, String, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.mixins import TimestampMixin, UUIDPrimaryKeyMixin, str_enum

if TYPE_CHECKING:
    from app.models.idea import Idea
    from app.models.message import Message
    from app.models.template import Template
    from app.models.user import User


class FrameworkType(StrEnum):
    """Supported brainstorming frameworks."""

    FREEFORM = "freeform"
    SCAMPER = "scamper"
    SIX_HATS = "sixhats"
    TEMPLATE = "template"


class SessionStatus(StrEnum):
    """Lifecycle status of a brainstorming session."""

    ACTIVE = "active"
    ARCHIVED = "archived"


class BrainstormSession(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """A user's brainstorming session containing messages and extracted ideas."""

    __tablename__ = "sessions"

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    framework: Mapped[FrameworkType] = mapped_column(
        str_enum(FrameworkType, name="framework_type"),
        default=FrameworkType.FREEFORM,
        nullable=False,
    )
    template_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("templates.id", ondelete="SET NULL"),
        nullable=True,
    )
    status: Mapped[SessionStatus] = mapped_column(
        str_enum(SessionStatus, name="session_status"),
        default=SessionStatus.ACTIVE,
        nullable=False,
    )
    model: Mapped[str] = mapped_column(String(255), default="auto", nullable=False)
    settings: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)

    user: Mapped["User"] = relationship("User", back_populates="sessions")
    template: Mapped["Template | None"] = relationship("Template", back_populates="sessions")
    messages: Mapped[list["Message"]] = relationship(
        "Message",
        back_populates="session",
        cascade="all, delete-orphan",
        order_by="Message.order_index",
    )
    ideas: Mapped[list["Idea"]] = relationship(
        "Idea",
        back_populates="session",
        cascade="all, delete-orphan",
    )

    def __repr__(self) -> str:
        return f"<BrainstormSession id={self.id} title={self.title!r} framework={self.framework}>"
