use crate::models::{FrameworkType, IdeaPublic, TemplateStepSchema};
use serde_json::Value;

#[derive(Debug, Clone, Copy)]
pub struct ScamperStep {
    pub step: i32,
    pub key: &'static str,
    pub title: &'static str,
    pub question: &'static str,
    pub instruction: &'static str,
}

pub const SCAMPER_STEPS: &[ScamperStep] = &[
    ScamperStep {
        step: 1,
        key: "S",
        title: "Substitute",
        question: "What materials, roles, rules, channels, or steps can be swapped?",
        instruction: "Focus on SUBSTITUTE: explore replacing core components, audiences, pricing units, delivery channels, or underlying technologies with unexpected alternatives.",
    },
    ScamperStep {
        step: 2,
        key: "C",
        title: "Combine",
        question: "What features, workflows, audiences, or domains can be merged?",
        instruction: "Focus on COMBINE: fuse two or more separate tools, rituals, business models, or user needs into a single cohesive concept.",
    },
    ScamperStep {
        step: 3,
        key: "A",
        title: "Adapt",
        question: "What works in another industry or domain that can be adapted here?",
        instruction: "Focus on ADAPT: borrow proven mechanics from unrelated industries, nature, games, or historical systems and translate them to this problem.",
    },
    ScamperStep {
        step: 4,
        key: "M",
        title: "Modify",
        question: "What can be magnified, minimized, simplified, or exaggerated?",
        instruction: "Focus on MODIFY: push scale, speed, frequency, aesthetic, or complexity to extremes (10x bigger, 10x simpler, instant, or ultra-premium).",
    },
    ScamperStep {
        step: 5,
        key: "P",
        title: "Put to Other Use",
        question: "Who else could use this, or what unexpected problem could it solve?",
        instruction: "Focus on PUT TO OTHER USE: repurpose the core asset, data, or workflow for completely new audiences, edge cases, or secondary markets.",
    },
    ScamperStep {
        step: 6,
        key: "E",
        title: "Eliminate",
        question: "What steps, features, costs, or assumptions can be stripped away?",
        instruction: "Focus on ELIMINATE: remove friction, middlemen, required setup, or sacred-cow features to make the idea radically leaner.",
    },
    ScamperStep {
        step: 7,
        key: "R",
        title: "Reverse",
        question: "What happens if we flip the sequence, incentive, or constraint?",
        instruction: "Focus on REVERSE / REARRANGE: invert who pays, who initiates, the order of operations, or turn the biggest constraint into the main selling point.",
    },
];

pub fn resolve_scamper_step(step_ref: Option<&str>) -> &'static ScamperStep {
    let Some(raw) = step_ref else {
        return &SCAMPER_STEPS[0];
    };
    let cleaned = raw.trim().to_uppercase();
    if let Ok(num) = cleaned.parse::<i32>() {
        if let Some(found) = SCAMPER_STEPS.iter().find(|s| s.step == num) {
            return found;
        }
        return &SCAMPER_STEPS[0];
    }
    SCAMPER_STEPS
        .iter()
        .find(|s| s.key == cleaned || s.title.to_uppercase() == cleaned)
        .unwrap_or(&SCAMPER_STEPS[0])
}

#[derive(Debug, Clone, Copy)]
pub struct ThinkingHat {
    pub id: &'static str,
    pub name: &'static str,
    pub focus: &'static str,
    pub temperature: f32,
    pub task_type: &'static str,
    pub instruction: &'static str,
}

pub const SIX_HATS: &[ThinkingHat] = &[
    ThinkingHat {
        id: "white",
        name: "White Hat",
        focus: "Facts, data & information gaps",
        temperature: 0.55,
        task_type: "general",
        instruction: "You are wearing the WHITE HAT (Objective Facts). Focus strictly on data, known constraints, user evidence, assumptions that need validation, and what information is missing. Avoid judgment or hype.",
    },
    ThinkingHat {
        id: "red",
        name: "Red Hat",
        focus: "Intuition, feelings & gut reactions",
        temperature: 0.85,
        task_type: "brainstorm",
        instruction: "You are wearing the RED HAT (Emotions & Intuition). Explore gut reactions, what feels exciting or uncomfortable, emotional hooks for users, and instinctive preferences without needing rational proof.",
    },
    ThinkingHat {
        id: "black",
        name: "Black Hat",
        focus: "Caution, risks & critical flaws",
        temperature: 0.5,
        task_type: "challenge",
        instruction: "You are wearing the BLACK HAT (Critical Caution). Act as a sharp, constructive devil's advocate: uncover failure modes, market risks, adoption friction, edge cases, and reasons an idea might stall.",
    },
    ThinkingHat {
        id: "yellow",
        name: "Yellow Hat",
        focus: "Optimism, upside & strategic value",
        temperature: 0.75,
        task_type: "brainstorm",
        instruction: "You are wearing the YELLOW HAT (Optimism & Value). Highlight best-case outcomes, hidden strengths, strategic advantages, compounding benefits, and why this idea could succeed.",
    },
    ThinkingHat {
        id: "green",
        name: "Green Hat",
        focus: "Creativity, lateral leaps & alternatives",
        temperature: 0.95,
        task_type: "brainstorm",
        instruction: "You are wearing the GREEN HAT (Pure Creativity). Generate bold alternatives, unconventional variations, lateral leaps, and fresh possibilities. Do not criticize or filter ideas in this mode.",
    },
    ThinkingHat {
        id: "blue",
        name: "Blue Hat",
        focus: "Process, synthesis & next actions",
        temperature: 0.6,
        task_type: "general",
        instruction: "You are wearing the BLUE HAT (Process & Control). Step back to organize the brainstorming session: synthesize themes, summarize top candidates, resolve open questions, and propose a crisp next-step agenda.",
    },
];

pub fn resolve_thinking_hat(hat_id: Option<&str>) -> &'static ThinkingHat {
    let Some(raw) = hat_id else {
        return &SIX_HATS[0];
    };
    let cleaned = raw.trim().to_lowercase();
    SIX_HATS
        .iter()
        .find(|h| h.id == cleaned || h.name.to_lowercase() == cleaned)
        .unwrap_or(&SIX_HATS[0])
}

pub fn build_base_system_prompt(app_name: &str, session_title: Option<&str>) -> String {
    let context_line = session_title
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| format!("\nCurrent brainstorm session topic: {s}."))
        .unwrap_or_default();

    format!(
        "You are {app_name}, an energetic and deeply creative brainstorming assistant. \
         Your job is to help the user generate original, specific, and practical ideas, \
         challenge assumptions constructively, and explore fresh angles.\n\n\
         Guidelines:\n\
         - Use clear Markdown structure: headings (`###`) for major ideas or sections, \
         bulleted lists for key details, Markdown tables when comparing options, and fenced \
         code blocks with language tags (e.g. ```python) for any code.\n\
         - Present distinct ideas cleanly with a descriptive title and a concise, \
         concrete explanation.\n\
         - Balance practical ideas with unexpected or lateral concepts.\n\
         - End with 1-2 focused questions or angles the user can explore next.{context_line}"
    )
}

pub struct BrainstormPlan {
    pub system_prompt: String,
    pub temperature: f32,
    pub task_type: &'static str,
    pub metadata: Value,
}

#[allow(clippy::too_many_arguments)]
pub fn build_brainstorm_plan(
    app_name: &str,
    session_title: &str,
    framework: FrameworkType,
    session_settings: &Value,
    template_info: Option<(&str, Option<&str>, &str, &[TemplateStepSchema])>,
    step_override: Option<&str>,
    template_step_override: Option<i32>,
    mode_override: Option<&str>,
    temperature_override: Option<f32>,
) -> BrainstormPlan {
    let mut layers = vec![build_base_system_prompt(app_name, Some(session_title))];
    let mut temperature = 0.85_f32;
    let mut task_type = "brainstorm";

    let settings_mode = session_settings
        .get("mode")
        .and_then(|v| v.as_str())
        .map(str::to_string);
    let active_mode = mode_override
        .map(|s| s.trim().to_lowercase())
        .filter(|s| !s.is_empty())
        .or(settings_mode);

    let mut resolved_step: Option<Value> = None;

    match framework {
        FrameworkType::Scamper => {
            let fallback_step = session_settings
                .get("scamper_step")
                .and_then(|v| v.as_str())
                .unwrap_or("S");
            let step = resolve_scamper_step(step_override.or(Some(fallback_step)));
            let overview = SCAMPER_STEPS
                .iter()
                .map(|s| format!("{}:{}", s.key, s.title))
                .collect::<Vec<_>>()
                .join(" -> ");
            layers.push(format!(
                "Active Framework: SCAMPER (7-step structured ideation)\n\
                 Sequence: {overview}\n\
                 Current Step ({}/7): {} — {}\n\
                 Guiding Question: {}\n\
                 Instruction: {}\n\
                 Generate concrete ideas anchored specifically in this SCAMPER lens, and suggest when to advance to the next SCAMPER letter.",
                step.step, step.key, step.title, step.question, step.instruction
            ));
            temperature = 0.8;
            resolved_step = Some(Value::String(step.key.to_string()));
        }
        FrameworkType::Sixhats => {
            let fallback_hat = session_settings
                .get("hat")
                .and_then(|v| v.as_str())
                .unwrap_or("white");
            let hat = resolve_thinking_hat(step_override.or(Some(fallback_hat)));
            let list = SIX_HATS
                .iter()
                .map(|h| format!("{} ({})", h.name, h.focus))
                .collect::<Vec<_>>()
                .join(" | ");
            layers.push(format!(
                "Active Framework: Six Thinking Hats (parallel perspective thinking)\n\
                 Available Hats: {list}\n\
                 Current Perspective: {} — {}\n\
                 Instruction: {}\n\
                 Stay strictly aligned with this hat's perspective throughout your response.",
                hat.name, hat.focus, hat.instruction
            ));
            temperature = hat.temperature;
            task_type = hat.task_type;
            resolved_step = Some(Value::String(hat.id.to_string()));
        }
        FrameworkType::Template => {
            if let Some((name, category, sys_prompt, steps)) = template_info {
                let current_step = template_step_override.or_else(|| {
                    session_settings
                        .get("template_step")
                        .and_then(|v| v.as_i64())
                        .map(|n| n as i32)
                });
                let mut lines = vec![
                    format!(
                        "Active Brainstorming Template: {name}{}",
                        category
                            .filter(|c| !c.is_empty())
                            .map(|c| format!(" (Category: {c})"))
                            .unwrap_or_default()
                    ),
                    format!("Template Guidance:\n{}", sys_prompt.trim()),
                ];
                if !steps.is_empty() {
                    lines.push("Guided Template Steps:".to_string());
                    let mut active_obj = None;
                    for s in steps {
                        let is_curr = current_step == Some(s.step);
                        let marker = if is_curr { " [CURRENT STEP]" } else { "" };
                        lines.push(format!(
                            "- Step {}: {}{} — {}",
                            s.step, s.title, marker, s.prompt
                        ));
                        if is_curr {
                            active_obj = Some(s);
                        }
                    }
                    if let Some(a) = active_obj {
                        lines.push(format!(
                            "Focus specifically on Step {} ({}) in your response, and invite the user to advance to the next step when ready.",
                            a.step, a.title
                        ));
                    }
                }
                layers.push(lines.join("\n\n"));
                temperature = 0.8;
                resolved_step = current_step.map(|n| Value::Number(n.into()));
            }
        }
        FrameworkType::Freeform => {
            if active_mode.as_deref() == Some("shower") {
                layers.push(
                    "Active Mode: IDEA SHOWER (High-Volume Rapid Ideation)\n\
                     Instruction: Generate a fast, high-energy burst of 8-12 diverse, unfiltered ideas. \
                     Favor breadth, novelty, and unexpected combinations over cautious analysis. \
                     Keep each idea punchy (one bold title + one vivid sentence)."
                        .to_string(),
                );
                temperature = 1.0;
            }
        }
    }

    if let Some(t) = temperature_override.or_else(|| {
        session_settings
            .get("temperature")
            .and_then(|v| v.as_f64())
            .map(|f| f as f32)
    }) {
        temperature = t.clamp(0.0, 1.5);
    }

    let metadata = serde_json::json!({
        "framework": framework.as_str(),
        "mode": active_mode,
        "step": resolved_step,
        "temperature": temperature,
    });

    BrainstormPlan {
        system_prompt: layers.join("\n\n---\n\n"),
        temperature,
        task_type,
        metadata,
    }
}

pub fn build_idea_extraction_messages(
    source_text: &str,
    session_title: Option<&str>,
    max_ideas: usize,
) -> Vec<(String, String)> {
    let topic_line = session_title
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| format!("Session topic: {s}\n"))
        .unwrap_or_default();
    let system_prompt = format!(
        "You are a precise structured-data extractor for a brainstorming workspace.\n\
         Extract discrete, actionable ideas from the provided brainstorming text.\n\
         Return ONLY valid JSON with a top-level key 'ideas' mapped to an array of up to {max_ideas} objects. Do not wrap the response in prose.\n\n\
         Each idea object must use this exact schema:\n\
         {{\n  \"title\": \"Concise 2-7 word title\",\n  \"description\": \"1-2 sentence concrete explanation of the idea\",\n  \"category\": \"Short 1-2 word category (e.g. Product, Growth, Technical, UX)\",\n  \"tags\": [\"lowercase-tag-1\", \"lowercase-tag-2\"],\n  \"priority\": 3\n}}\n\
         Use integer priority 1..5 based on apparent impact & clarity (5 highest). Skip conversational greetings, clarifying questions, or duplicate ideas."
    );
    let user_prompt = format!(
        "{topic_line}Extract up to {max_ideas} distinct ideas from this brainstorming output:\n\n{}",
        source_text.trim()
    );
    vec![
        ("system".to_string(), system_prompt),
        ("user".to_string(), user_prompt),
    ]
}

pub fn refinement_spec(action: &str) -> Option<(&'static str, f32, &'static str, &'static str)> {
    match action.trim().to_lowercase().as_str() {
        "expand" => Some((
            "Expanded",
            0.65,
            "brainstorm",
            "EXPAND this seed idea in full practical depth:\n1. Core mechanics & user experience\n2. Target user persona & crisp value proposition\n3. Step-by-step MVP execution plan\n4. Potential implementation hurdles & first measurable milestone",
        )),
        "combine" => Some((
            "Combined Hybrid",
            0.8,
            "brainstorm",
            "COMBINE these separate ideas into ONE novel hybrid concept:\n1. Identify unexpected synergies between the selected concepts\n2. Define the unified hybrid product/concept & why the whole beats the parts\n3. Explain how the merged workflow or business model works in practice",
        )),
        "challenge" => Some((
            "Stress-Tested",
            0.45,
            "challenge",
            "CHALLENGE this idea rigorously as a constructive devil's advocate:\n1. Expose hidden assumptions, operational bottlenecks, and market risks\n2. Highlight technical, adoption, or economic blind spots\n3. Propose 3 concrete hardest questions & specific hardening pivots to address them",
        )),
        "reframe" => Some((
            "Reframed",
            0.85,
            "brainstorm",
            "REFRAME this idea from a radically fresh angle, audience, or industry:\n1. Shift the customer segment, delivery channel, pricing model, or core metaphor\n2. Explain what new value unlocks under this alternative framing\n3. Outline a concrete experiment to validate the reframed concept",
        )),
        _ => None,
    }
}

pub fn build_refinement_messages(
    action: &str,
    instruction: &str,
    ideas: &[IdeaPublic],
    session_title: Option<&str>,
    instructions: Option<&str>,
) -> Vec<(String, String)> {
    let topic_line = session_title
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| format!("Session topic: {s}\n"))
        .unwrap_or_default();

    let idea_blocks = ideas
        .iter()
        .enumerate()
        .map(|(idx, item)| {
            let desc = item
                .description
                .as_deref()
                .unwrap_or("No description provided.");
            let cat = item.category.as_deref().unwrap_or("General");
            let tags = if item.tags.is_empty() {
                "none".to_string()
            } else {
                item.tags.join(", ")
            };
            format!(
                "Idea {}: {}\n- Category: {}\n- Status: {}\n- Tags: {}\n- Description: {}",
                idx + 1,
                item.title,
                cat,
                item.status.as_str(),
                tags,
                desc
            )
        })
        .collect::<Vec<_>>()
        .join("\n\n");

    let direction = instructions
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| format!("\nUser direction / focus: {s}\n"))
        .unwrap_or_default();

    let system_prompt = format!(
        "You are a strategic brainstorming refinement specialist.\n{instruction}\n\n\
         Output format requirements:\n\
         1. Write concise (~250-350 words), structured markdown analysis with clear headings and bullet points.\n\
         2. At the very end of your response, append a fenced ```json code block describing the resulting refined idea card using this exact JSON shape:\n\
         ```json\n{{\n  \"title\": \"Crisp updated 3-8 word title\",\n  \"description\": \"Concise 2-3 sentence synthesis of the refined outcome\",\n  \"category\": \"Short category name\",\n  \"tags\": [\"tag-1\", \"tag-2\", \"tag-3\"],\n  \"priority\": 4\n}}\n```"
    );

    let user_prompt = format!(
        "{topic_line}Requested refinement action: {}\n{direction}\nTarget idea card(s):\n\n{idea_blocks}",
        action.to_uppercase()
    );

    vec![
        ("system".to_string(), system_prompt),
        ("user".to_string(), user_prompt),
    ]
}

pub fn build_mindmap_clustering_messages(
    session_title: &str,
    ideas: &[IdeaPublic],
) -> Vec<(String, String)> {
    let idea_lines = ideas
        .iter()
        .map(|item| {
            let cat = item.category.as_deref().unwrap_or("Unassigned");
            let summary: String = item
                .description
                .as_deref()
                .unwrap_or("")
                .chars()
                .take(140)
                .collect();
            format!(
                "- id=\"{}\" | title=\"{}\" | category=\"{}\" | summary=\"{}\"",
                item.id, item.title, cat, summary
            )
        })
        .collect::<Vec<_>>()
        .join("\n");

    let system_prompt = "You organize brainstorming ideas into a clean mind map tree.\n\
         Group the provided ideas into 2 to 6 crisp, meaningful thematic branch labels \
         (1-3 words each, e.g. 'Core Product', 'Distribution', 'Business Model', 'Tech Risk').\n\
         Return ONLY valid JSON with this exact schema and no markdown prose:\n\
         {\n  \"topic\": \"Short 2-6 word central topic title\",\n  \"branches\": [\n    {\"label\": \"Branch Name\", \"idea_ids\": [\"exact-uuid-1\", \"exact-uuid-2\"]}\n  ]\n}\n\
         Every input idea id should appear in at most one branch; prefer covering all input ids.".to_string();

    let user_prompt = format!(
        "Session title: {session_title}\n\nOrganize these {} ideas into mind map branches:\n{idea_lines}",
        ideas.len()
    );

    vec![
        ("system".to_string(), system_prompt),
        ("user".to_string(), user_prompt),
    ]
}
