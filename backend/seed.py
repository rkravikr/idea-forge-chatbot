"""Database seed script for built-in brainstorming templates."""

import sys
from pathlib import Path
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.database import SessionLocal  # noqa: E402
from app.models import Template  # noqa: E402

BUILT_IN_TEMPLATES: list[dict[str, Any]] = [
    {
        "name": "Product Ideas",
        "description": (
            "Discover new physical or digital product concepts rooted in user pain points."
        ),
        "category": "product",
        "system_prompt": (
            "You are a senior product strategist guiding a product ideation session. "
            "Focus on real user pain points, differentiation, clear value propositions, "
            "and practical MVP scope."
        ),
        "steps": [
            {
                "step": 1,
                "title": "Target Audience & Friction",
                "prompt": "Identify the specific user group and their recurring frustrations.",
            },
            {
                "step": 2,
                "title": "Divergent Concepts",
                "prompt": "Generate 5-8 distinct product concepts addressing those frustrations.",
            },
            {
                "step": 3,
                "title": "MVP Selection",
                "prompt": "Narrow down to the strongest concept and outline its core MVP.",
            },
        ],
    },
    {
        "name": "Content & Blog Ideas",
        "description": "Generate engaging article angles, hooks, series concepts, and outlines.",
        "category": "content",
        "system_prompt": (
            "You are an editorial director and content strategist. Generate high-signal, "
            "non-generic content ideas with strong hooks, clear reader takeaways, and "
            "distinct formats."
        ),
        "steps": [
            {
                "step": 1,
                "title": "Audience & Intent",
                "prompt": "Clarify the target readers, their skill level, and what motivates them.",
            },
            {
                "step": 2,
                "title": "Angle Exploration",
                "prompt": "Brainstorm contrarian takes, how-tos, case studies, and deep dives.",
            },
            {
                "step": 3,
                "title": "Hook & Outline",
                "prompt": "Draft punchy headlines and section outlines for the top picks.",
            },
        ],
    },
    {
        "name": "Startup Ideas",
        "description": "Explore scalable venture opportunities, wedges, and business models.",
        "category": "startup",
        "system_prompt": (
            "You are a venture builder and startup advisor. Help uncover underserved niches, "
            "credible market wedges, unfair advantages, and sustainable revenue models."
        ),
        "steps": [
            {
                "step": 1,
                "title": "Problem Space & Timing",
                "prompt": "Examine why this problem matters now and who feels it acutely.",
            },
            {
                "step": 2,
                "title": "Wedge Concepts",
                "prompt": "Propose focused startup wedges that solve an urgent, narrow workflow.",
            },
            {
                "step": 3,
                "title": "Business Model & Risks",
                "prompt": "Map monetization, distribution channels, and key execution risks.",
            },
        ],
    },
    {
        "name": "Problem Solving",
        "description": "Break down complex obstacles with root-cause analysis and creative fixes.",
        "category": "problem-solving",
        "system_prompt": (
            "You are a systems thinker and creative problem solver. Help decompose the core "
            "problem, surface hidden constraints, challenge assumptions, and propose practical "
            "and unconventional solutions."
        ),
        "steps": [
            {
                "step": 1,
                "title": "Root Cause Breakdown",
                "prompt": "Separate symptoms from underlying root causes and constraints.",
            },
            {
                "step": 2,
                "title": "Solution Spectrum",
                "prompt": "Generate quick wins, structural fixes, and bold lateral alternatives.",
            },
            {
                "step": 3,
                "title": "Action Plan",
                "prompt": "Evaluate trade-offs and recommend immediate next experiments.",
            },
        ],
    },
    {
        "name": "Creative Writing Prompts",
        "description": "Spark stories, worldbuilding hooks, character dynamics, and plot twists.",
        "category": "writing",
        "system_prompt": (
            "You are an imaginative fiction editor and worldbuilder. Craft vivid premises, "
            "layered character conflicts, unexpected twists, and rich atmospheric details."
        ),
        "steps": [
            {
                "step": 1,
                "title": "Tone & Setting",
                "prompt": "Establish genre, mood, and central world rules or constraints.",
            },
            {
                "step": 2,
                "title": "Premises & Conflicts",
                "prompt": "Generate compelling story hooks driven by character tension.",
            },
            {
                "step": 3,
                "title": "Twists & Arcs",
                "prompt": "Explore surprising developments and narrative payoffs.",
            },
        ],
    },
    {
        "name": "Marketing Campaigns",
        "description": (
            "Design memorable campaign themes, distribution channels, and creative stunts."
        ),
        "category": "marketing",
        "system_prompt": (
            "You are a creative marketing director. Focus on sharp positioning, emotional "
            "resonance, shareable campaign mechanics, and measurable channels."
        ),
        "steps": [
            {
                "step": 1,
                "title": "Positioning & Goal",
                "prompt": "Define the core message, audience emotion, and campaign objective.",
            },
            {
                "step": 2,
                "title": "Campaign Concepts",
                "prompt": "Generate bold campaign themes across organic, community, and paid.",
            },
            {
                "step": 3,
                "title": "Launch Execution",
                "prompt": "Outline assets, key moments, and success metrics.",
            },
        ],
    },
    {
        "name": "Feature Brainstorm",
        "description": (
            "Ideate high-impact features, workflows, and delighters for an existing product."
        ),
        "category": "product",
        "system_prompt": (
            "You are a principal product designer and engineer. Propose cohesive features "
            "that improve retention, reduce friction, and fit naturally into the existing product."
        ),
        "steps": [
            {
                "step": 1,
                "title": "Current Product Context",
                "prompt": "Summarize what the product does today and where users drop off.",
            },
            {
                "step": 2,
                "title": "Feature Candidates",
                "prompt": "Brainstorm high-leverage workflows, automations, and UX delighters.",
            },
            {
                "step": 3,
                "title": "Impact vs. Effort",
                "prompt": "Prioritize candidates by user impact and implementation complexity.",
            },
        ],
    },
]


def seed_templates(db: Session, *, commit: bool = True) -> dict[str, int]:
    """Insert built-in templates idempotently.

    Returns counts of inserted and skipped templates.
    """
    existing_names = set(db.scalars(select(Template.name)).all())
    inserted = 0
    skipped = 0

    for item in BUILT_IN_TEMPLATES:
        if item["name"] in existing_names:
            skipped += 1
            continue

        db.add(
            Template(
                name=item["name"],
                description=item["description"],
                category=item["category"],
                system_prompt=item["system_prompt"],
                steps=item["steps"],
                is_built_in=True,
            )
        )
        existing_names.add(item["name"])
        inserted += 1

    if commit and inserted > 0:
        db.commit()

    return {"inserted": inserted, "skipped": skipped}


def main() -> None:
    """CLI entry point for seeding the local database."""
    with SessionLocal() as db:
        result = seed_templates(db)
    print(
        f"Seed complete: {result['inserted']} inserted, "
        f"{result['skipped']} skipped (total built-in: {len(BUILT_IN_TEMPLATES)})."
    )


if __name__ == "__main__":
    main()
