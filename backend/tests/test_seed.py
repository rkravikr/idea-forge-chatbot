"""Tests for database template seeding."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Template
from seed import BUILT_IN_TEMPLATES, seed_templates


def test_seed_templates_inserts_and_is_idempotent(db_session: Session) -> None:
    first_run = seed_templates(db_session)
    assert first_run == {"inserted": len(BUILT_IN_TEMPLATES), "skipped": 0}

    rows = db_session.scalars(select(Template)).all()
    assert len(rows) == len(BUILT_IN_TEMPLATES)
    assert all(row.is_built_in for row in rows)
    assert all(bool(row.system_prompt) for row in rows)
    assert all(isinstance(row.steps, list) and len(row.steps) > 0 for row in rows)

    second_run = seed_templates(db_session)
    assert second_run == {"inserted": 0, "skipped": len(BUILT_IN_TEMPLATES)}

    rows_after = db_session.scalars(select(Template)).all()
    assert len(rows_after) == len(BUILT_IN_TEMPLATES)
