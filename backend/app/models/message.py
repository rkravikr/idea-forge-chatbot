"""Chat message ORM model."""

import uuid
from enum import StrEnum
from typing import TYPE_CHECKING, Any

from sqlalchemy import JSON, ForeignKey, Integer, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.mixins import CreatedAtMixin, UUIDPrimaryKeyMixin, str_enum

if TYPE_CHECKING:
    from app.models.idea import Idea
    from app.models.session import BrainstormSession


class MessageRole(StrEnum):
    """Message author role."""

    USER = "user"
    ASSISTANT = "assistant"
    SYSTEM = "system"


class Message(UUIDPrimaryKeyMixin, CreatedAtMixin, Base):
    """Individual message in a brainstorming session."""

    __tablename__ = "messages"

    session_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("sessions.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    role: Mapped[MessageRole] = mapped_column(
        str_enum(MessageRole, name="message_role"),
        nullable=False,
    )
    content: Mapped[str] = mapped_column(Text, nullable=False)
    # "metadata" is reserved by SQLAlchemy's DeclarativeBase; map DB column explicitly.
    extra_metadata: Mapped[dict[str, Any]] = mapped_column(
        "metadata",
        JSON,
        default=dict,
        nullable=False,
    )
    order_index: Mapped[int] = mapped_column(Integer, nullable=False)

    session: Mapped["BrainstormSession"] = relationship(
        "BrainstormSession",
        back_populates="messages",
    )
    ideas: Mapped[list["Idea"]] = relationship(
        "Idea",
        back_populates="message",
    )

    def __repr__(self) -> str:
        return f"<Message id={self.id} role={self.role} order_index={self.order_index}>"
