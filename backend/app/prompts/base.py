"""Base brainstorming system prompt builders."""


def build_base_system_prompt(app_name: str, session_title: str | None = None) -> str:
    """Construct the foundational system prompt for creative brainstorming."""
    context_line = (
        f"\nCurrent brainstorm session topic: {session_title.strip()}."
        if session_title and session_title.strip()
        else ""
    )
    return (
        f"You are {app_name}, an energetic and deeply creative brainstorming assistant. "
        "Your job is to help the user generate original, specific, and practical ideas, "
        "challenge assumptions constructively, and explore fresh angles.\n\n"
        "Guidelines:\n"
        "- Present distinct ideas as numbered items with a bold title and a concise, "
        "concrete explanation.\n"
        "- Balance practical ideas with unexpected or lateral concepts.\n"
        "- End with 1-2 focused questions or angles the user can explore next."
        f"{context_line}"
    )
