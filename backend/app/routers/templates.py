"""Brainstorming templates endpoints."""

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.template import Template
from app.models.user import User
from app.schemas.auth import MessageResponse
from app.schemas.template import TemplateCreate, TemplateListResponse, TemplatePublic
from app.utils.dependencies import get_current_user

router = APIRouter(prefix="/api/templates", tags=["templates"])


@router.get("", response_model=TemplateListResponse)
def list_templates(
    _current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    category: Annotated[str | None, Query(max_length=100)] = None,
) -> TemplateListResponse:
    """List built-in and custom brainstorming templates."""
    stmt = select(Template)
    if category and category.strip():
        stmt = stmt.where(func.lower(Template.category) == category.strip().lower())

    stmt = stmt.order_by(Template.is_built_in.desc(), Template.name.asc())
    templates = list(db.scalars(stmt).all())
    return TemplateListResponse(
        templates=[TemplatePublic.model_validate(t) for t in templates],
        total=len(templates),
    )


@router.post("", response_model=TemplatePublic, status_code=status.HTTP_201_CREATED)
def create_template(
    payload: TemplateCreate,
    _current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> TemplatePublic:
    """Create a custom brainstorming template."""
    existing = db.scalar(
        select(Template).where(func.lower(Template.name) == payload.name.lower())
    )
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"A template named '{payload.name}' already exists",
        )

    steps_data = [step.model_dump() for step in payload.steps] if payload.steps else None
    template = Template(
        name=payload.name,
        description=payload.description,
        category=payload.category or "custom",
        system_prompt=payload.system_prompt,
        steps=steps_data,
        is_built_in=False,
    )
    db.add(template)
    db.commit()
    db.refresh(template)
    return TemplatePublic.model_validate(template)


@router.delete("/{template_id}", response_model=MessageResponse)
def delete_template(
    template_id: uuid.UUID,
    _current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> MessageResponse:
    """Delete a custom template (built-in templates are protected)."""
    template = db.scalar(select(Template).where(Template.id == template_id))
    if template is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Template not found",
        )
    if template.is_built_in:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Built-in templates cannot be deleted",
        )

    db.delete(template)
    db.commit()
    return MessageResponse(detail="Template deleted")
