use sqlx::{sqlite::SqlitePoolOptions, SqlitePool};
use uuid::Uuid;

use crate::{error::AppError, models::TemplateStepSchema};

/// Encode UUID identically to SQLAlchemy's SQLite CHAR(32) lowercase hex storage.
pub fn db_uuid(id: Uuid) -> String {
    id.simple().to_string()
}

pub fn parse_uuid(raw: &str) -> Result<Uuid, AppError> {
    Uuid::parse_str(raw.trim()).map_err(|_| AppError::Unprocessable("Invalid UUID".to_string()))
}

struct BuiltInTemplateDef {
    name: &'static str,
    description: &'static str,
    category: &'static str,
    system_prompt: &'static str,
    steps: &'static [(i32, &'static str, &'static str)],
}

const BUILT_IN_TEMPLATES: &[BuiltInTemplateDef] = &[
    BuiltInTemplateDef {
        name: "Product Ideas",
        description: "Discover new physical or digital product concepts rooted in user pain points.",
        category: "product",
        system_prompt: "You are a senior product strategist guiding a product ideation session. Focus on real user pain points, differentiation, clear value propositions, and practical MVP scope.",
        steps: &[
            (1, "Target Audience & Friction", "Identify the specific user group and their recurring frustrations."),
            (2, "Divergent Concepts", "Generate 5-8 distinct product concepts addressing those frustrations."),
            (3, "MVP Selection", "Narrow down to the strongest concept and outline its core MVP."),
        ],
    },
    BuiltInTemplateDef {
        name: "Content & Blog Ideas",
        description: "Generate engaging article angles, hooks, series concepts, and outlines.",
        category: "content",
        system_prompt: "You are an editorial director and content strategist. Generate high-signal, non-generic content ideas with strong hooks, clear reader takeaways, and distinct formats.",
        steps: &[
            (1, "Audience & Intent", "Clarify the target readers, their skill level, and what motivates them."),
            (2, "Angle Exploration", "Brainstorm contrarian takes, how-tos, case studies, and deep dives."),
            (3, "Hook & Outline", "Draft punchy headlines and section outlines for the top picks."),
        ],
    },
    BuiltInTemplateDef {
        name: "Startup Ideas",
        description: "Explore scalable venture opportunities, wedges, and business models.",
        category: "startup",
        system_prompt: "You are a venture builder and startup advisor. Help uncover underserved niches, credible market wedges, unfair advantages, and sustainable revenue models.",
        steps: &[
            (1, "Problem Space & Timing", "Examine why this problem matters now and who feels it acutely."),
            (2, "Wedge Concepts", "Propose focused startup wedges that solve an urgent, narrow workflow."),
            (3, "Business Model & Risks", "Map monetization, distribution channels, and key execution risks."),
        ],
    },
    BuiltInTemplateDef {
        name: "Problem Solving",
        description: "Break down complex obstacles with root-cause analysis and creative fixes.",
        category: "problem-solving",
        system_prompt: "You are a systems thinker and creative problem solver. Help decompose the core problem, surface hidden constraints, challenge assumptions, and propose practical and unconventional solutions.",
        steps: &[
            (1, "Root Cause Breakdown", "Separate symptoms from underlying root causes and constraints."),
            (2, "Solution Spectrum", "Generate quick wins, structural fixes, and bold lateral alternatives."),
            (3, "Action Plan", "Evaluate trade-offs and recommend immediate next experiments."),
        ],
    },
    BuiltInTemplateDef {
        name: "Creative Writing Prompts",
        description: "Spark stories, worldbuilding hooks, character dynamics, and plot twists.",
        category: "writing",
        system_prompt: "You are an imaginative fiction editor and worldbuilder. Craft vivid premises, layered character conflicts, unexpected twists, and rich atmospheric details.",
        steps: &[
            (1, "Tone & Setting", "Establish genre, mood, and central world rules or constraints."),
            (2, "Premises & Conflicts", "Generate compelling story hooks driven by character tension."),
            (3, "Twists & Arcs", "Explore surprising developments and narrative payoffs."),
        ],
    },
    BuiltInTemplateDef {
        name: "Marketing Campaigns",
        description: "Design memorable campaign themes, distribution channels, and creative stunts.",
        category: "marketing",
        system_prompt: "You are a creative marketing director. Focus on sharp positioning, emotional resonance, shareable campaign mechanics, and measurable channels.",
        steps: &[
            (1, "Positioning & Goal", "Define the core message, audience emotion, and campaign objective."),
            (2, "Campaign Concepts", "Generate bold campaign themes across organic, community, and paid."),
            (3, "Launch Execution", "Outline assets, key moments, and success metrics."),
        ],
    },
    BuiltInTemplateDef {
        name: "Feature Brainstorm",
        description: "Ideate high-impact features, workflows, and delighters for an existing product.",
        category: "product",
        system_prompt: "You are a principal product designer and engineer. Propose cohesive features that improve retention, reduce friction, and fit naturally into the existing product.",
        steps: &[
            (1, "Current Product Context", "Summarize what the product does today and where users drop off."),
            (2, "Feature Candidates", "Brainstorm high-leverage workflows, automations, and UX delighters."),
            (3, "Impact vs. Effort", "Prioritize candidates by user impact and implementation complexity."),
        ],
    },
];

pub async fn init_pool_and_seed(database_url: &str) -> Result<SqlitePool, AppError> {
    if let Some(file_path) = database_url
        .strip_prefix("sqlite://")
        .map(|s| s.split('?').next().unwrap_or(s))
        .filter(|s| !s.is_empty() && *s != ":memory:")
    {
        if let Some(parent) = std::path::Path::new(file_path).parent() {
            if !parent.as_os_str().is_empty() {
                let _ = std::fs::create_dir_all(parent);
            }
        }
    }

    let pool = SqlitePoolOptions::new()
        .max_connections(8)
        .connect(database_url)
        .await?;

    sqlx::query("PRAGMA foreign_keys = ON;")
        .execute(&pool)
        .await?;

    ensure_schema(&pool).await?;
    seed_built_in_templates(&pool).await?;
    Ok(pool)
}

async fn ensure_schema(pool: &SqlitePool) -> Result<(), AppError> {
    let ddl = r#"
    CREATE TABLE IF NOT EXISTS templates (
        id TEXT PRIMARY KEY NOT NULL,
        name VARCHAR(255) NOT NULL UNIQUE,
        description TEXT,
        category VARCHAR(100),
        system_prompt TEXT NOT NULL,
        steps JSON,
        is_built_in BOOLEAN NOT NULL DEFAULT 0,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY NOT NULL,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(320) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        avatar_url TEXT,
        openrouter_api_key_enc TEXT,
        settings JSON NOT NULL DEFAULT '{}',
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS ix_users_email ON users (email);

    CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        framework VARCHAR(32) NOT NULL DEFAULT 'freeform',
        template_id TEXT REFERENCES templates(id) ON DELETE SET NULL,
        status VARCHAR(32) NOT NULL DEFAULT 'active',
        model VARCHAR(255) NOT NULL DEFAULT 'auto',
        settings JSON NOT NULL DEFAULT '{}',
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS ix_sessions_user_id ON sessions (user_id);

    CREATE TABLE IF NOT EXISTS messages (
        id TEXT PRIMARY KEY NOT NULL,
        session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
        role VARCHAR(32) NOT NULL,
        content TEXT NOT NULL,
        metadata JSON NOT NULL DEFAULT '{}',
        order_index INTEGER NOT NULL DEFAULT 0,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS ix_messages_session_id ON messages (session_id);

    CREATE TABLE IF NOT EXISTS ideas (
        id TEXT PRIMARY KEY NOT NULL,
        session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
        message_id TEXT REFERENCES messages(id) ON DELETE SET NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        category VARCHAR(100),
        tags JSON NOT NULL DEFAULT '[]',
        priority INTEGER CHECK (priority IS NULL OR (priority >= 1 AND priority <= 5)),
        status VARCHAR(32) NOT NULL DEFAULT 'raw',
        parent_idea_id TEXT REFERENCES ideas(id) ON DELETE SET NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS ix_ideas_session_id ON ideas (session_id);
    "#;

    for stmt in ddl.split(';') {
        let trimmed = stmt.trim();
        if !trimmed.is_empty() {
            sqlx::query(trimmed).execute(pool).await?;
        }
    }

    // Backfill avatar_url column if opening an older Python DB created before fe26f6b02609
    let has_avatar: Option<(i64,)> = sqlx::query_as(
        "SELECT 1 FROM pragma_table_info('users') WHERE name = 'avatar_url' LIMIT 1",
    )
    .fetch_optional(pool)
    .await?;

    if has_avatar.is_none() {
        sqlx::query("ALTER TABLE users ADD COLUMN avatar_url TEXT")
            .execute(pool)
            .await?;
    }

    let has_key_enc: Option<(i64,)> = sqlx::query_as(
        "SELECT 1 FROM pragma_table_info('users') WHERE name = 'openrouter_api_key_enc' LIMIT 1",
    )
    .fetch_optional(pool)
    .await?;

    if has_key_enc.is_none() {
        sqlx::query("ALTER TABLE users ADD COLUMN openrouter_api_key_enc TEXT")
            .execute(pool)
            .await?;
    }

    Ok(())
}

pub async fn seed_built_in_templates(pool: &SqlitePool) -> Result<(), AppError> {
    for tpl in BUILT_IN_TEMPLATES {
        let existing: Option<(String,)> =
            sqlx::query_as("SELECT id FROM templates WHERE name = ? LIMIT 1")
                .bind(tpl.name)
                .fetch_optional(pool)
                .await?;
        if existing.is_some() {
            continue;
        }

        let steps: Vec<TemplateStepSchema> = tpl
            .steps
            .iter()
            .map(|(step, title, prompt)| TemplateStepSchema {
                step: *step,
                title: (*title).to_string(),
                prompt: (*prompt).to_string(),
            })
            .collect();
        let steps_json = serde_json::to_string(&steps).unwrap_or_else(|_| "[]".to_string());

        sqlx::query(
            "INSERT INTO templates (id, name, description, category, system_prompt, steps, is_built_in) \
             VALUES (?, ?, ?, ?, ?, ?, 1)",
        )
        .bind(db_uuid(Uuid::new_v4()))
        .bind(tpl.name)
        .bind(tpl.description)
        .bind(tpl.category)
        .bind(tpl.system_prompt)
        .bind(steps_json)
        .execute(pool)
        .await?;
    }
    Ok(())
}
