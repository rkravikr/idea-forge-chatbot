"""Prompts and configuration specs for AI-assisted idea refinement actions."""

from dataclasses import dataclass
from typing import Literal

from app.models.idea import Idea

RefinementAction = Literal["expand", "combine", "challenge", "reframe"]


@dataclass(frozen=True)
class RefinementSpec:
    """Prompt behavior, temperature, and model routing per refinement action."""

    action: RefinementAction
    label: str
    temperature: float
    task_type: str
    instruction: str


REFINEMENT_SPECS: dict[RefinementAction, RefinementSpec] = {
    "expand": RefinementSpec(
        action="expand",
        label="Expanded",
        temperature=0.65,
        task_type="brainstorm",
        instruction=(
            "EXPAND this seed idea in full practical depth:\n"
            "1. Core mechanics & user experience\n"
            "2. Target user persona & crisp value proposition\n"
            "3. Step-by-step MVP execution plan\n"
            "4. Potential implementation hurdles & first measurable milestone"
        ),
    ),
    "combine": RefinementSpec(
        action="combine",
        label="Combined Hybrid",
        temperature=0.8,
        task_type="brainstorm",
        instruction=(
            "COMBINE these separate ideas into ONE novel hybrid concept:\n"
            "1. Identify unexpected synergies between the selected concepts\n"
            "2. Define the unified hybrid product/concept & why the whole beats the parts\n"
            "3. Explain how the merged workflow or business model works in practice"
        ),
    ),
    "challenge": RefinementSpec(
        action="challenge",
        label="Stress-Tested",
        temperature=0.45,
        task_type="challenge",
        instruction=(
            "CHALLENGE this idea rigorously as a constructive devil's advocate:\n"
            "1. Expose hidden assumptions, operational bottlenecks, and market risks\n"
            "2. Highlight technical, adoption, or economic blind spots\n"
            "3. Propose 3 concrete hardest questions & specific hardening pivots to address them"
        ),
    ),
    "reframe": RefinementSpec(
        action="reframe",
        label="Reframed",
        temperature=0.85,
        task_type="brainstorm",
        instruction=(
            "REFRAME this idea from a radically fresh angle, audience, or industry:\n"
            "1. Shift the customer segment, delivery channel, pricing model, or core metaphor\n"
            "2. Explain what new value unlocks under this alternative framing\n"
            "3. Outline a concrete experiment to validate the reframed concept"
        ),
    ),
}


def get_refinement_spec(action: RefinementAction) -> RefinementSpec:
    """Look up the refinement spec for an action."""
    return REFINEMENT_SPECS[action]


def build_refinement_messages(
    *,
    action: RefinementAction,
    ideas: list[Idea],
    session_title: str | None = None,
    instructions: str | None = None,
) -> list[dict[str, str]]:
    """Construct system + user prompt messages for refining one or more ideas."""
    spec = get_refinement_spec(action)
    topic_line = f"Session topic: {session_title.strip()}\n" if session_title else ""

    idea_blocks: list[str] = []
    for idx, item in enumerate(ideas, start=1):
        desc = item.description or "No description provided."
        cat = item.category or "General"
        tags = ", ".join(item.tags) if item.tags else "none"
        idea_blocks.append(
            f"Idea {idx}: {item.title}\n"
            f"- Category: {cat}\n"
            f"- Status: {item.status.value}\n"
            f"- Tags: {tags}\n"
            f"- Description: {desc}"
        )

    direction = (
        f"\nUser direction / focus: {instructions.strip()}\n"
        if instructions and instructions.strip()
        else ""
    )

    system_prompt = (
        "You are a strategic brainstorming refinement specialist.\n"
        f"{spec.instruction}\n\n"
        "Output format requirements:\n"
        "1. Write concise (~250-350 words), structured markdown analysis with clear headings "
        "and bullet points.\n"
        "2. At the very end of your response, append a fenced ```json code block describing "
        "the resulting refined idea card using this exact JSON shape:\n"
        "```json\n"
        "{\n"
        '  "title": "Crisp updated 3-8 word title",\n'
        '  "description": "Concise 2-3 sentence synthesis of the refined outcome",\n'
        '  "category": "Short category name",\n'
        '  "tags": ["tag-1", "tag-2", "tag-3"],\n'
        '  "priority": 4\n'
        "}\n"
        "```"
    )

    user_prompt = (
        f"{topic_line}"
        f"Requested refinement action: {action.upper()}\n"
        f"{direction}\n"
        "Target idea card(s):\n\n" + "\n\n".join(idea_blocks)
    )

    return [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": user_prompt},
    ]
