"""Template-specific system prompt layer builders."""

from app.models.template import Template


def build_template_prompt_layer(
    template: Template,
    *,
    current_step: int | None = None,
) -> str:
    """Construct the template prompt layer appended to the base system prompt."""
    lines = [
        f"Active Brainstorming Template: {template.name}"
        + (f" (Category: {template.category})" if template.category else ""),
        f"Template Guidance:\n{template.system_prompt.strip()}",
    ]

    steps = template.steps or []
    if steps:
        lines.append("Guided Template Steps:")
        active_step_obj = None
        for step in steps:
            step_num = step.get("step")
            title = step.get("title", "")
            prompt = step.get("prompt", "")
            is_current = current_step is not None and step_num == current_step
            marker = " [CURRENT STEP]" if is_current else ""
            lines.append(f"- Step {step_num}: {title}{marker} — {prompt}")
            if is_current:
                active_step_obj = step

        if active_step_obj is not None:
            lines.append(
                f"Focus specifically on Step {active_step_obj.get('step')} "
                f"({active_step_obj.get('title')}) in your response, and invite the user "
                "to advance to the next step when ready."
            )

    return "\n\n".join(lines)
