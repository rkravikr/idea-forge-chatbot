"""Session export rendering (Markdown, structured JSON, and PDF)."""

import re
import unicodedata
import uuid
from dataclasses import dataclass
from datetime import datetime
from typing import Any

from fpdf import FPDF
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.models.idea import Idea, IdeaStatus
from app.models.message import Message
from app.models.mixins import utc_now
from app.models.session import BrainstormSession
from app.models.template import Template
from app.schemas.idea import IdeaPublic
from app.services.session_service import get_owned_session

_STATUS_ORDER = (
    IdeaStatus.ACTIONABLE,
    IdeaStatus.REFINED,
    IdeaStatus.RAW,
    IdeaStatus.ARCHIVED,
)

_STATUS_LABELS: dict[IdeaStatus, str] = {
    IdeaStatus.ACTIONABLE: "Actionable",
    IdeaStatus.REFINED: "Refined",
    IdeaStatus.RAW: "Raw",
    IdeaStatus.ARCHIVED: "Archived",
}

_PDF_CHAR_REPLACEMENTS = str.maketrans(
    {
        "—": "--",
        "–": "-",
        "−": "-",
        "→": "->",
        "←": "<-",
        "↔": "<->",
        "•": "-",
        "·": "-",
        "…": "...",
        "“": '"',
        "”": '"',
        "‘": "'",
        "’": "'",
        "★": "*",
        "☆": "*",
        "✓": "[x]",
        "✗": "[ ]",
        "\u00a0": " ",
    }
)


@dataclass(frozen=True)
class ExportBundle:
    """Complete snapshot of an owned brainstorming session ready for export."""

    session: BrainstormSession
    template_name: str | None
    ideas: list[Idea]
    messages: list[Message]
    exported_at: datetime


def build_export_filename(session_title: str, extension: str) -> str:
    """Create a clean ASCII download filename derived from app name & session title."""
    app_slug = re.sub(r"[^a-z0-9]+", "-", settings.APP_NAME.lower()).strip("-") or "ideaforge"
    raw_ascii = (
        unicodedata.normalize("NFKD", session_title or "session")
        .encode("ascii", "ignore")
        .decode("ascii")
    )
    title_slug = re.sub(r"[^a-z0-9]+", "-", raw_ascii.lower()).strip("-")[:48] or "brainstorm"
    clean_ext = extension.lstrip(".").lower()
    return f"{app_slug}-{title_slug}.{clean_ext}"


def _pdf_safe_text(raw: str | None) -> str:
    """Convert Unicode text cleanly to Latin-1 compatible text for built-in PDF fonts."""
    if not raw:
        return ""
    translated = raw.translate(_PDF_CHAR_REPLACEMENTS)
    normalized = unicodedata.normalize("NFKC", translated)
    return normalized.encode("latin-1", errors="ignore").decode("latin-1")


def load_export_bundle(
    db: Session,
    *,
    session_id: uuid.UUID,
    user_id: uuid.UUID,
    include_archived: bool = False,
) -> ExportBundle:
    """Load an owned session along with its template name, ideas, and message history."""
    session = get_owned_session(db, session_id=session_id, user_id=user_id)

    template_name: str | None = None
    if session.template_id is not None:
        tpl = db.scalar(select(Template).where(Template.id == session.template_id))
        if tpl is not None:
            template_name = tpl.name

    ideas_stmt = select(Idea).where(Idea.session_id == session.id)
    if not include_archived:
        ideas_stmt = ideas_stmt.where(Idea.status != IdeaStatus.ARCHIVED)
    ideas_stmt = ideas_stmt.order_by(
        Idea.priority.is_(None).asc(),
        Idea.priority.desc(),
        Idea.created_at.asc(),
    )
    ideas = list(db.scalars(ideas_stmt).all())

    messages = list(
        db.scalars(
            select(Message)
            .where(Message.session_id == session.id)
            .order_by(Message.order_index.asc(), Message.created_at.asc())
        ).all()
    )

    return ExportBundle(
        session=session,
        template_name=template_name,
        ideas=ideas,
        messages=messages,
        exported_at=utc_now(),
    )


def render_markdown_export(
    bundle: ExportBundle,
    *,
    include_transcript: bool = True,
) -> tuple[str, str]:
    """Render a structured Markdown report of the session, ideas, and transcript."""
    sess = bundle.session
    idea_title_by_id = {idea.id: idea.title for idea in bundle.ideas}
    exported_iso = bundle.exported_at.strftime("%Y-%m-%d %H:%M UTC")

    lines: list[str] = [
        f"# {sess.title}",
        "",
        f"> Exported from **{settings.APP_NAME}** on {exported_iso}",
        "",
        "## Session Overview",
        "",
        f"- **Framework:** `{sess.framework.value}`",
        f"- **Model:** `{sess.model}`",
        f"- **Status:** `{sess.status.value}`",
    ]
    if bundle.template_name:
        lines.append(f"- **Template:** {bundle.template_name}")
    lines.extend(
        [
            f"- **Ideas Captured:** {len(bundle.ideas)}",
            f"- **Messages:** {len(bundle.messages)}",
            "",
            "---",
            "",
            "## Idea Board",
            "",
        ]
    )

    if not bundle.ideas:
        lines.extend(["_No ideas recorded in this session yet._", ""])
    else:
        for status_val in _STATUS_ORDER:
            grouped = [idea for idea in bundle.ideas if idea.status == status_val]
            if not grouped:
                continue
            lines.append(f"### {_STATUS_LABELS[status_val]} ({len(grouped)})")
            lines.append("")
            for idea in grouped:
                prio_label = f" `[P{idea.priority}]`" if idea.priority is not None else ""
                lines.append(f"#### {idea.title}{prio_label}")
                meta_parts: list[str] = []
                if idea.category:
                    meta_parts.append(f"**Category:** {idea.category}")
                if idea.tags:
                    meta_parts.append(
                        "**Tags:** " + ", ".join(f"`#{t}`" for t in idea.tags)
                    )
                if idea.parent_idea_id and idea.parent_idea_id in idea_title_by_id:
                    meta_parts.append(
                        f"**Derived from:** {idea_title_by_id[idea.parent_idea_id]}"
                    )
                if meta_parts:
                    lines.append(" · ".join(meta_parts))
                if idea.description:
                    lines.extend(["", idea.description.strip()])
                lines.append("")

    if include_transcript:
        lines.extend(["---", "", "## Brainstorming Transcript", ""])
        if not bundle.messages:
            lines.extend(["_No conversation messages in this session._", ""])
        else:
            for msg in bundle.messages:
                speaker = "You" if msg.role.value == "user" else settings.APP_NAME
                model_note = (
                    f" (`{msg.extra_metadata['model']}`)"
                    if isinstance(msg.extra_metadata, dict)
                    and isinstance(msg.extra_metadata.get("model"), str)
                    else ""
                )
                lines.append(f"### {speaker}{model_note}")
                lines.append("")
                lines.append(msg.content.strip())
                lines.append("")

    filename = build_export_filename(sess.title, "md")
    return filename, "\n".join(lines).rstrip() + "\n"


def render_json_export(
    bundle: ExportBundle,
    *,
    include_transcript: bool = True,
) -> tuple[str, dict[str, Any]]:
    """Render a machine-readable JSON document with session, ideas, and optional transcript."""
    sess = bundle.session
    status_counts = {
        status_val.value: sum(1 for item in bundle.ideas if item.status == status_val)
        for status_val in _STATUS_ORDER
    }
    categories = sorted(
        {
            item.category.strip()
            for item in bundle.ideas
            if item.category and item.category.strip()
        }
    )

    payload: dict[str, Any] = {
        "app": settings.APP_NAME,
        "exported_at": bundle.exported_at.isoformat(),
        "session": {
            "id": str(sess.id),
            "title": sess.title,
            "framework": sess.framework.value,
            "template_id": str(sess.template_id) if sess.template_id else None,
            "template_name": bundle.template_name,
            "status": sess.status.value,
            "model": sess.model,
            "settings": sess.settings or {},
            "created_at": sess.created_at.isoformat(),
            "updated_at": sess.updated_at.isoformat(),
        },
        "summary": {
            "total_ideas": len(bundle.ideas),
            "total_messages": len(bundle.messages),
            "status_counts": status_counts,
            "categories": categories,
        },
        "ideas": [
            IdeaPublic.model_validate(item).model_dump(mode="json")
            for item in bundle.ideas
        ],
    }

    if include_transcript:
        payload["messages"] = [
            {
                "id": str(msg.id),
                "role": msg.role.value,
                "content": msg.content,
                "metadata": msg.extra_metadata or {},
                "order_index": msg.order_index,
                "created_at": msg.created_at.isoformat(),
            }
            for msg in bundle.messages
        ]

    filename = build_export_filename(sess.title, "json")
    return filename, payload


class _SessionReportPDF(FPDF):
    """Custom FPDF report subclass with clean header/footer styling."""

    def __init__(self, header_title: str) -> None:
        super().__init__()
        self._header_title = _pdf_safe_text(header_title)[:70]

    def header(self) -> None:
        if self.page_no() == 1:
            return
        self.set_font("Helvetica", "I", 8)
        self.set_text_color(120, 120, 130)
        self.cell(0, 6, f"{_pdf_safe_text(settings.APP_NAME)} | {self._header_title}")
        self.ln(8)

    def footer(self) -> None:
        self.set_y(-13)
        self.set_font("Helvetica", "", 8)
        self.set_text_color(130, 130, 140)
        self.cell(0, 8, f"Page {self.page_no()}/{{nb}}", align="R")


def render_pdf_export(
    bundle: ExportBundle,
    *,
    include_transcript: bool = True,
) -> tuple[str, bytes]:
    """Generate a clean multi-section PDF document from the session snapshot."""
    sess = bundle.session
    idea_title_by_id = {idea.id: idea.title for idea in bundle.ideas}

    pdf = _SessionReportPDF(sess.title)
    pdf.alias_nb_pages()
    pdf.set_margins(15, 16, 15)
    pdf.set_auto_page_break(auto=True, margin=16)
    pdf.add_page()

    # Accent banner
    pdf.set_fill_color(139, 92, 246)
    pdf.rect(15, 14, 180, 2.5, style="F")
    pdf.set_y(20)

    pdf.set_font("Helvetica", "B", 18)
    pdf.set_text_color(24, 24, 27)
    pdf.multi_cell(
        0,
        8,
        _pdf_safe_text(sess.title) or "Brainstorming Session",
        new_x="LMARGIN",
        new_y="NEXT",
        wrapmode="CHAR",
    )

    exported_str = bundle.exported_at.strftime("%Y-%m-%d %H:%M UTC")
    meta_line = (
        f"Exported from {_pdf_safe_text(settings.APP_NAME)} on {exported_str}  |  "
        f"Framework: {sess.framework.value}  |  Ideas: {len(bundle.ideas)}  |  "
        f"Messages: {len(bundle.messages)}"
    )
    pdf.set_font("Helvetica", "", 9)
    pdf.set_text_color(90, 90, 102)
    pdf.multi_cell(0, 5, _pdf_safe_text(meta_line), new_x="LMARGIN", new_y="NEXT")
    pdf.ln(5)

    # Ideas section
    pdf.set_font("Helvetica", "B", 13)
    pdf.set_text_color(88, 28, 135)
    pdf.cell(0, 7, "Idea Board", new_x="LMARGIN", new_y="NEXT")
    pdf.set_draw_color(220, 220, 226)
    pdf.line(15, pdf.get_y(), 195, pdf.get_y())
    pdf.ln(4)

    if not bundle.ideas:
        pdf.set_font("Helvetica", "I", 10)
        pdf.set_text_color(100, 100, 110)
        pdf.cell(0, 6, "No ideas recorded in this session yet.", new_x="LMARGIN", new_y="NEXT")
        pdf.ln(4)
    else:
        for status_val in _STATUS_ORDER:
            grouped = [idea for idea in bundle.ideas if idea.status == status_val]
            if not grouped:
                continue

            pdf.set_font("Helvetica", "B", 11)
            pdf.set_text_color(39, 39, 42)
            pdf.cell(
                0,
                6,
                f"{_STATUS_LABELS[status_val]} ({len(grouped)})",
                new_x="LMARGIN",
                new_y="NEXT",
            )
            pdf.ln(1)

            for idea in grouped:
                prio_tag = f" [P{idea.priority}]" if idea.priority is not None else ""
                pdf.set_x(15)
                pdf.set_font("Helvetica", "B", 10)
                pdf.set_text_color(24, 24, 27)
                pdf.multi_cell(
                    0,
                    5.5,
                    _pdf_safe_text(f"- {idea.title}{prio_tag}"),
                    new_x="LMARGIN",
                    new_y="NEXT",
                    wrapmode="CHAR",
                )

                sub_bits: list[str] = []
                if idea.category:
                    sub_bits.append(f"Category: {idea.category}")
                if idea.tags:
                    sub_bits.append("Tags: " + ", ".join(idea.tags))
                if idea.parent_idea_id and idea.parent_idea_id in idea_title_by_id:
                    sub_bits.append(f"Derived from: {idea_title_by_id[idea.parent_idea_id]}")

                if sub_bits:
                    pdf.set_x(19)
                    pdf.set_font("Helvetica", "I", 8.5)
                    pdf.set_text_color(105, 105, 118)
                    pdf.multi_cell(
                        0,
                        4.5,
                        _pdf_safe_text(" | ".join(sub_bits)),
                        new_x="LMARGIN",
                        new_y="NEXT",
                        wrapmode="CHAR",
                    )

                if idea.description:
                    pdf.set_x(19)
                    pdf.set_font("Helvetica", "", 9.5)
                    pdf.set_text_color(55, 55, 65)
                    pdf.multi_cell(
                        0,
                        5,
                        _pdf_safe_text(idea.description.strip()),
                        new_x="LMARGIN",
                        new_y="NEXT",
                        wrapmode="CHAR",
                    )
                pdf.ln(2.5)

    if include_transcript and bundle.messages:
        pdf.ln(3)
        pdf.set_font("Helvetica", "B", 13)
        pdf.set_text_color(88, 28, 135)
        pdf.cell(0, 7, "Brainstorming Transcript", new_x="LMARGIN", new_y="NEXT")
        pdf.set_draw_color(220, 220, 226)
        pdf.line(15, pdf.get_y(), 195, pdf.get_y())
        pdf.ln(4)

        for msg in bundle.messages:
            speaker = "You" if msg.role.value == "user" else settings.APP_NAME
            pdf.set_x(15)
            pdf.set_font("Helvetica", "B", 9.5)
            pdf.set_text_color(88, 28, 135 if speaker != "You" else 39)
            pdf.cell(0, 5, _pdf_safe_text(f"{speaker}:"), new_x="LMARGIN", new_y="NEXT")

            pdf.set_x(15)
            pdf.set_font("Helvetica", "", 9.5)
            pdf.set_text_color(45, 45, 52)
            pdf.multi_cell(
                0,
                5,
                _pdf_safe_text(msg.content.strip()) or "-",
                new_x="LMARGIN",
                new_y="NEXT",
                wrapmode="CHAR",
            )
            pdf.ln(3)

    filename = build_export_filename(sess.title, "pdf")
    return filename, bytes(pdf.output())
