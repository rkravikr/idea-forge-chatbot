"""Prompt builders for AI-assisted mind map thematic branch clustering."""

from app.models.idea import Idea


def build_mindmap_clustering_messages(
    *,
    session_title: str,
    ideas: list[Idea],
) -> list[dict[str, str]]:
    """Construct prompt asking a free AI model to organize ideas into mind map branches."""
    idea_lines = "\n".join(
        f'- id="{item.id}" | title="{item.title}" | category="{item.category or "Unassigned"}" '
        f'| summary="{(item.description or "")[:140]}"'
        for item in ideas
    )

    system_prompt = (
        "You organize brainstorming ideas into a clean mind map tree.\n"
        "Group the provided ideas into 2 to 6 crisp, meaningful thematic branch labels "
        "(1-3 words each, e.g. 'Core Product', 'Distribution', 'Business Model', 'Tech Risk').\n"
        "Return ONLY valid JSON with this exact schema and no markdown prose:\n"
        "{\n"
        '  "topic": "Short 2-6 word central topic title",\n'
        '  "branches": [\n'
        '    {"label": "Branch Name", "idea_ids": ["exact-uuid-1", "exact-uuid-2"]}\n'
        "  ]\n"
        "}\n"
        "Every input idea id should appear in at most one branch; prefer covering all input ids."
    )

    user_prompt = (
        f"Session title: {session_title}\n\n"
        f"Organize these {len(ideas)} ideas into mind map branches:\n{idea_lines}"
    )
    return [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": user_prompt},
    ]
