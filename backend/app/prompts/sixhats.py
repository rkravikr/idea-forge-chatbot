"""Six Thinking Hats framework definitions and prompt builders."""

from dataclasses import dataclass


@dataclass(frozen=True)
class ThinkingHat:
    """Single perspective in Edward de Bono's Six Thinking Hats method."""

    id: str
    name: str
    focus: str
    temperature: float
    task_type: str
    instruction: str


SIX_HATS: tuple[ThinkingHat, ...] = (
    ThinkingHat(
        id="white",
        name="White Hat",
        focus="Facts, data & information gaps",
        temperature=0.55,
        task_type="general",
        instruction=(
            "You are wearing the WHITE HAT (Objective Facts). Focus strictly on data, "
            "known constraints, user evidence, assumptions that need validation, and "
            "what information is missing. Avoid judgment or hype."
        ),
    ),
    ThinkingHat(
        id="red",
        name="Red Hat",
        focus="Intuition, feelings & gut reactions",
        temperature=0.85,
        task_type="brainstorm",
        instruction=(
            "You are wearing the RED HAT (Emotions & Intuition). Explore gut reactions, "
            "what feels exciting or uncomfortable, emotional hooks for users, and "
            "instinctive preferences without needing rational proof."
        ),
    ),
    ThinkingHat(
        id="black",
        name="Black Hat",
        focus="Caution, risks & critical flaws",
        temperature=0.5,
        task_type="challenge",
        instruction=(
            "You are wearing the BLACK HAT (Critical Caution). Act as a sharp, constructive "
            "devil's advocate: uncover failure modes, market risks, adoption friction, "
            "edge cases, and reasons an idea might stall."
        ),
    ),
    ThinkingHat(
        id="yellow",
        name="Yellow Hat",
        focus="Optimism, upside & strategic value",
        temperature=0.75,
        task_type="brainstorm",
        instruction=(
            "You are wearing the YELLOW HAT (Optimism & Value). Highlight best-case outcomes, "
            "hidden strengths, strategic advantages, compounding benefits, and why this "
            "idea could succeed."
        ),
    ),
    ThinkingHat(
        id="green",
        name="Green Hat",
        focus="Creativity, lateral leaps & alternatives",
        temperature=0.95,
        task_type="brainstorm",
        instruction=(
            "You are wearing the GREEN HAT (Pure Creativity). Generate bold alternatives, "
            "unconventional variations, lateral leaps, and fresh possibilities. Do not "
            "criticize or filter ideas in this mode."
        ),
    ),
    ThinkingHat(
        id="blue",
        name="Blue Hat",
        focus="Process, synthesis & next actions",
        temperature=0.6,
        task_type="general",
        instruction=(
            "You are wearing the BLUE HAT (Process & Control). Step back to organize the "
            "brainstorming session: synthesize themes, summarize top candidates, resolve "
            "open questions, and propose a crisp next-step agenda."
        ),
    ),
)


def get_thinking_hat(hat_id: str | None) -> ThinkingHat:
    """Resolve a Six Thinking Hats perspective by id, defaulting to 'white'."""
    if not hat_id:
        return SIX_HATS[0]
    cleaned = hat_id.strip().lower()
    for hat in SIX_HATS:
        if hat.id == cleaned or hat.name.lower() == cleaned:
            return hat
    return SIX_HATS[0]


def build_sixhats_prompt_layer(hat_id: str | None) -> str:
    """Build the Six Thinking Hats prompt layer for the active hat."""
    current = get_thinking_hat(hat_id)
    hats_list = " | ".join(f"{h.name} ({h.focus})" for h in SIX_HATS)
    return (
        "Active Framework: Six Thinking Hats (parallel perspective thinking)\n"
        f"Available Hats: {hats_list}\n"
        f"Current Perspective: {current.name} — {current.focus}\n"
        f"Instruction: {current.instruction}\n"
        "Stay strictly aligned with this hat's perspective throughout your response."
    )
