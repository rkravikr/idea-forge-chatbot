"""Tests for SQLAlchemy ORM schema, relationships, enums, and constraints."""

import uuid

import pytest
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import (
    Base,
    BrainstormSession,
    FrameworkType,
    Idea,
    IdeaStatus,
    Message,
    MessageRole,
    SessionStatus,
    Template,
    User,
)


def test_all_expected_tables_registered() -> None:
    assert set(Base.metadata.tables.keys()) == {
        "users",
        "templates",
        "sessions",
        "messages",
        "ideas",
    }


def test_message_table_has_metadata_column() -> None:
    assert "metadata" in Message.__table__.c


def test_full_relationship_graph(db_session: Session) -> None:
    user = User(
        name="Ada Lovelace",
        email="ada@example.com",
        password_hash="hashed-secret",
        settings={"theme": "dark"},
    )
    template = Template(
        name="Custom Test Template",
        description="Test description",
        category="test",
        system_prompt="Help brainstorm.",
        steps=[{"step": 1, "title": "Start"}],
        is_built_in=False,
    )
    db_session.add_all([user, template])
    db_session.flush()

    session = BrainstormSession(
        user_id=user.id,
        title="Sustainable Packaging",
        framework=FrameworkType.SCAMPER,
        template_id=template.id,
        status=SessionStatus.ACTIVE,
        model="auto",
        settings={"temperature": 0.8},
    )
    db_session.add(session)
    db_session.flush()

    msg = Message(
        session_id=session.id,
        role=MessageRole.ASSISTANT,
        content="1. Mycelium foam inserts",
        extra_metadata={"framework_step": "Substitute"},
        order_index=1,
    )
    db_session.add(msg)
    db_session.flush()

    parent_idea = Idea(
        session_id=session.id,
        message_id=msg.id,
        title="Mycelium Foam Inserts",
        description="Biodegradable protective packaging grown from agricultural waste.",
        category="Materials",
        tags=["eco", "packaging"],
        priority=5,
        status=IdeaStatus.RAW,
    )
    db_session.add(parent_idea)
    db_session.flush()

    child_idea = Idea(
        session_id=session.id,
        message_id=msg.id,
        title="Modular Mycelium Inserts",
        description="Interlocking reusable mycelium blocks.",
        category="Materials",
        tags=["eco", "modular"],
        priority=4,
        status=IdeaStatus.REFINED,
        parent_idea_id=parent_idea.id,
    )
    db_session.add(child_idea)
    db_session.commit()

    db_session.refresh(user)
    db_session.refresh(session)
    db_session.refresh(parent_idea)

    assert len(user.sessions) == 1
    assert user.sessions[0].template is not None
    assert user.sessions[0].template.name == "Custom Test Template"
    assert session.messages[0].extra_metadata == {"framework_step": "Substitute"}
    assert len(parent_idea.child_ideas) == 1
    assert parent_idea.child_ideas[0].title == "Modular Mycelium Inserts"


def test_sqlite_foreign_keys_enforced(db_session: Session) -> None:
    orphan_session = BrainstormSession(
        user_id=uuid.uuid4(),
        title="Orphan",
    )
    db_session.add(orphan_session)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_idea_priority_check_constraint(db_session: Session) -> None:
    user = User(name="Tester", email="tester@example.com", password_hash="hash")
    db_session.add(user)
    db_session.flush()

    session = BrainstormSession(user_id=user.id, title="Constraint Test")
    db_session.add(session)
    db_session.flush()

    invalid_idea = Idea(session_id=session.id, title="Bad Priority", priority=6)
    db_session.add(invalid_idea)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()
