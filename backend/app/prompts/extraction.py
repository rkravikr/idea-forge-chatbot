"""Prompts for extracting structured idea cards from brainstorming conversations."""


def build_idea_extraction_messages(
    *,
    source_text: str,
    session_title: str | None = None,
    max_ideas: int = 8,
) -> list[dict[str, str]]:
    """Construct messages prompting a free model to extract structured idea JSON."""
    topic_line = f"Session topic: {session_title.strip()}\n" if session_title else ""
    system_prompt = (
        "You are a precise structured-data extractor for a brainstorming workspace.\n"
        "Extract discrete, actionable ideas from the provided brainstorming text.\n"
        "Return ONLY valid JSON with a top-level key 'ideas' mapped to an array of up to "
        f"{max_ideas} objects. Do not wrap the response in prose.\n\n"
        "Each idea object must use this exact schema:\n"
        '{\n'
        '  "title": "Concise 2-7 word title",\n'
        '  "description": "1-2 sentence concrete explanation of the idea",\n'
        '  "category": "Short 1-2 word category (e.g. Product, Growth, Technical, UX)",\n'
        '  "tags": ["lowercase-tag-1", "lowercase-tag-2"],\n'
        '  "priority": 3\n'
        '}\n'
        "Use integer priority 1..5 based on apparent impact & clarity (5 highest). "
        "Skip conversational greetings, clarifying questions, or duplicate ideas."
    )
    user_prompt = (
        f"{topic_line}"
        f"Extract up to {max_ideas} distinct ideas from this brainstorming output:\n\n"
        f"{source_text.strip()}"
    )
    return [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": user_prompt},
    ]
