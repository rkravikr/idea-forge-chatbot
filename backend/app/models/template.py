"""Template ORM model for reusable brainstorming presets."""

from typing import TYPE_CHECKING, Any

from sqlalchemy import JSON, Boolean, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.mixins import CreatedAtMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.models.session import BrainstormSession


class Template(UUIDPrimaryKeyMixin, CreatedAtMixin, Base):
    """Built-in or user-defined brainstorming template."""

    __tablename__ = "templates"

    name: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    category: Mapped[str | None] = mapped_column(String(100), nullable=True)
    system_prompt: Mapped[str] = mapped_column(Text, nullable=False)
    steps: Mapped[list[dict[str, Any]] | None] = mapped_column(JSON, nullable=True)
    is_built_in: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    sessions: Mapped[list["BrainstormSession"]] = relationship(
        "BrainstormSession",
        back_populates="template",
    )

    def __repr__(self) -> str:
        return f"<Template id={self.id} name={self.name!r} built_in={self.is_built_in}>"
