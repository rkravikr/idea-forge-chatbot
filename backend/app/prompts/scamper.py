"""SCAMPER brainstorming framework definitions and prompt builders."""

from dataclasses import dataclass


@dataclass(frozen=True)
class ScamperStep:
    """Single step in the 7-stage SCAMPER ideation lens."""

    step: int
    key: str
    title: str
    question: str
    instruction: str


SCAMPER_STEPS: tuple[ScamperStep, ...] = (
    ScamperStep(
        step=1,
        key="S",
        title="Substitute",
        question="What materials, roles, rules, channels, or steps can be swapped?",
        instruction=(
            "Focus on SUBSTITUTE: explore replacing core components, audiences, "
            "pricing units, delivery channels, or underlying technologies with unexpected "
            "alternatives."
        ),
    ),
    ScamperStep(
        step=2,
        key="C",
        title="Combine",
        question="What features, workflows, audiences, or domains can be merged?",
        instruction=(
            "Focus on COMBINE: fuse two or more separate tools, rituals, business models, "
            "or user needs into a single cohesive concept."
        ),
    ),
    ScamperStep(
        step=3,
        key="A",
        title="Adapt",
        question="What works in another industry or domain that can be adapted here?",
        instruction=(
            "Focus on ADAPT: borrow proven mechanics from unrelated industries, nature, "
            "games, or historical systems and translate them to this problem."
        ),
    ),
    ScamperStep(
        step=4,
        key="M",
        title="Modify",
        question="What can be magnified, minimized, simplified, or exaggerated?",
        instruction=(
            "Focus on MODIFY: push scale, speed, frequency, aesthetic, or complexity to "
            "extremes (10x bigger, 10x simpler, instant, or ultra-premium)."
        ),
    ),
    ScamperStep(
        step=5,
        key="P",
        title="Put to Other Use",
        question="Who else could use this, or what unexpected problem could it solve?",
        instruction=(
            "Focus on PUT TO OTHER USE: repurpose the core asset, data, or workflow "
            "for completely new audiences, edge cases, or secondary markets."
        ),
    ),
    ScamperStep(
        step=6,
        key="E",
        title="Eliminate",
        question="What steps, features, costs, or assumptions can be stripped away?",
        instruction=(
            "Focus on ELIMINATE: remove friction, middlemen, required setup, or sacred-cow "
            "features to make the idea radically leaner."
        ),
    ),
    ScamperStep(
        step=7,
        key="R",
        title="Reverse",
        question="What happens if we flip the sequence, incentive, or constraint?",
        instruction=(
            "Focus on REVERSE / REARRANGE: invert who pays, who initiates, the order of "
            "operations, or turn the biggest constraint into the main selling point."
        ),
    ),
)


def get_scamper_step(step_ref: str | int | None) -> ScamperStep:
    """Resolve a SCAMPER step by key ('S'..'R'), title, or 1-based step number."""
    if step_ref is None:
        return SCAMPER_STEPS[0]

    if isinstance(step_ref, int):
        for item in SCAMPER_STEPS:
            if item.step == step_ref:
                return item
        return SCAMPER_STEPS[0]

    cleaned = step_ref.strip().upper()
    if cleaned.isdigit():
        return get_scamper_step(int(cleaned))

    for item in SCAMPER_STEPS:
        if item.key == cleaned or item.title.upper() == cleaned:
            return item
    return SCAMPER_STEPS[0]


def build_scamper_prompt_layer(step_ref: str | int | None) -> str:
    """Build the SCAMPER framework prompt layer for the active step."""
    current = get_scamper_step(step_ref)
    overview = " -> ".join(f"{s.key}:{s.title}" for s in SCAMPER_STEPS)
    return (
        "Active Framework: SCAMPER (7-step structured ideation)\n"
        f"Sequence: {overview}\n"
        f"Current Step ({current.step}/7): {current.key} — {current.title}\n"
        f"Guiding Question: {current.question}\n"
        f"Instruction: {current.instruction}\n"
        "Generate concrete ideas anchored specifically in this SCAMPER lens, and suggest "
        "when to advance to the next SCAMPER letter."
    )
