"""Brainstorming framework orchestration and layered system prompt assembly."""

from dataclasses import dataclass
from typing import Any

from app.config import settings
from app.models.session import BrainstormSession, FrameworkType
from app.models.template import Template
from app.prompts.base import build_base_system_prompt
from app.prompts.scamper import build_scamper_prompt_layer, get_scamper_step
from app.prompts.sixhats import build_sixhats_prompt_layer, get_thinking_hat
from app.prompts.templates import build_template_prompt_layer


@dataclass(frozen=True)
class BrainstormExecutionPlan:
    """Resolved prompt, temperature, task routing, and metadata for an AI turn."""

    system_prompt: str
    temperature: float
    task_type: str
    framework: FrameworkType
    mode: str | None
    framework_step: str | int | None
    metadata: dict[str, Any]


def build_idea_shower_prompt_layer() -> str:
    """Build prompt instructions for high-temperature rapid-fire Idea Shower mode."""
    return (
        "Active Mode: IDEA SHOWER (High-Volume Rapid Ideation)\n"
        "Instruction: Generate a fast, high-energy burst of 8-12 diverse, unfiltered ideas. "
        "Favor breadth, novelty, and unexpected combinations over cautious analysis. "
        "Keep each idea punchy (one bold title + one vivid sentence)."
    )


def build_brainstorm_plan(
    *,
    session: BrainstormSession,
    template: Template | None = None,
    framework_override: FrameworkType | None = None,
    framework_step_override: str | int | None = None,
    template_step_override: int | None = None,
    mode_override: str | None = None,
    temperature_override: float | None = None,
) -> BrainstormExecutionPlan:
    """Assemble the layered system prompt and execution settings for a chat turn."""
    session_settings = dict(session.settings or {})
    active_framework = framework_override or session.framework
    active_mode = (
        mode_override.strip().lower()
        if isinstance(mode_override, str) and mode_override.strip()
        else session_settings.get("mode")
    )

    layers = [build_base_system_prompt(settings.APP_NAME, session.title)]
    resolved_temperature = 0.85
    resolved_task_type = "brainstorm"
    resolved_step: str | int | None = None

    if active_framework == FrameworkType.SCAMPER:
        step_ref = (
            framework_step_override
            if framework_step_override is not None
            else session_settings.get("scamper_step", "S")
        )
        scamper_step = get_scamper_step(step_ref)
        layers.append(build_scamper_prompt_layer(scamper_step.key))
        resolved_temperature = 0.8
        resolved_task_type = "brainstorm"
        resolved_step = scamper_step.key

    elif active_framework == FrameworkType.SIX_HATS:
        hat_ref = (
            str(framework_step_override)
            if framework_step_override is not None
            else str(session_settings.get("hat", "white"))
        )
        hat = get_thinking_hat(hat_ref)
        layers.append(build_sixhats_prompt_layer(hat.id))
        resolved_temperature = hat.temperature
        resolved_task_type = hat.task_type
        resolved_step = hat.id

    elif active_framework == FrameworkType.TEMPLATE and template is not None:
        raw_step = (
            template_step_override
            if template_step_override is not None
            else session_settings.get("template_step")
        )
        current_step = int(raw_step) if isinstance(raw_step, int) else None
        layers.append(build_template_prompt_layer(template, current_step=current_step))
        resolved_temperature = 0.8
        resolved_task_type = "brainstorm"
        resolved_step = current_step

    elif active_mode == "shower":
        layers.append(build_idea_shower_prompt_layer())
        resolved_temperature = 1.0
        resolved_task_type = "brainstorm"
        resolved_step = "shower"

    if temperature_override is not None:
        resolved_temperature = temperature_override

    metadata: dict[str, Any] = {
        "framework": active_framework.value,
        "temperature": resolved_temperature,
    }
    if active_mode:
        metadata["mode"] = active_mode
    if resolved_step is not None:
        metadata["framework_step"] = resolved_step

    return BrainstormExecutionPlan(
        system_prompt="\n\n".join(layers),
        temperature=resolved_temperature,
        task_type=resolved_task_type,
        framework=active_framework,
        mode=active_mode if isinstance(active_mode, str) else None,
        framework_step=resolved_step,
        metadata=metadata,
    )
