use axum::{
    extract::{Path, Query, State},
    http::StatusCode,
    Json,
};
use serde::Deserialize;
use serde_json::Value;
use uuid::Uuid;

use crate::{
    ai::validate_free_model_id,
    auth::AuthUser,
    db::{db_uuid, parse_uuid},
    error::AppError,
    models::{
        now_iso, parse_db_timestamp, FrameworkType, MessageResponse, SessionListResponse,
        SessionPublic, SessionStatus,
    },
    AppState,
};

#[derive(Debug, Deserialize)]
pub struct SessionListQuery {
    pub status: Option<String>,
    pub q: Option<String>,
    pub framework: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct SessionCreate {
    pub title: Option<String>,
    pub framework: Option<FrameworkType>,
    pub template_id: Option<String>,
    pub model: Option<String>,
    pub settings: Option<Value>,
}

#[derive(Debug, Deserialize)]
pub struct SessionUpdate {
    pub title: Option<String>,
    pub framework: Option<FrameworkType>,
    pub status: Option<SessionStatus>,
    pub model: Option<String>,
    pub settings: Option<Value>,
}

type SessionRow = (
    String,
    String,
    String,
    String,
    Option<String>,
    String,
    String,
    String,
    String,
    String,
    i64,
    i64,
);

fn row_to_session(row: SessionRow) -> Result<SessionPublic, AppError> {
    let (
        id,
        user_id,
        title,
        framework,
        template_id,
        status,
        model,
        settings_str,
        created_at,
        updated_at,
        message_count,
        idea_count,
    ) = row;
    let settings = serde_json::from_str(&settings_str)
        .unwrap_or_else(|_| Value::Object(Default::default()));
    Ok(SessionPublic {
        id: parse_uuid(&id)?,
        user_id: parse_uuid(&user_id)?,
        title,
        framework: FrameworkType::from_db(&framework),
        template_id: template_id.as_deref().map(parse_uuid).transpose()?,
        status: SessionStatus::from_db(&status),
        model,
        settings,
        message_count,
        idea_count,
        created_at: parse_db_timestamp(&created_at),
        updated_at: parse_db_timestamp(&updated_at),
    })
}

pub async fn load_owned_session(
    state: &AppState,
    session_id: Uuid,
    user_id: Uuid,
) -> Result<SessionPublic, AppError> {
    let row: Option<SessionRow> = sqlx::query_as(
        "SELECT s.id, s.user_id, s.title, s.framework, s.template_id, s.status, s.model, \
         s.settings, s.created_at, s.updated_at, \
         (SELECT COUNT(*) FROM messages m WHERE m.session_id = s.id), \
         (SELECT COUNT(*) FROM ideas i WHERE i.session_id = s.id) \
         FROM sessions s WHERE s.id = ? AND s.user_id = ? LIMIT 1",
    )
    .bind(db_uuid(session_id))
    .bind(db_uuid(user_id))
    .fetch_optional(&state.pool)
    .await?;

    let Some(r) = row else {
        return Err(AppError::NotFound("Brainstorming session not found".into()));
    };
    row_to_session(r)
}

pub async fn list_sessions(
    AuthUser(user): AuthUser,
    State(state): State<AppState>,
    Query(query): Query<SessionListQuery>,
) -> Result<Json<SessionListResponse>, AppError> {
    let rows: Vec<SessionRow> = sqlx::query_as(
        "SELECT s.id, s.user_id, s.title, s.framework, s.template_id, s.status, s.model, \
         s.settings, s.created_at, s.updated_at, \
         (SELECT COUNT(*) FROM messages m WHERE m.session_id = s.id), \
         (SELECT COUNT(*) FROM ideas i WHERE i.session_id = s.id) \
         FROM sessions s WHERE s.user_id = ? ORDER BY s.updated_at DESC",
    )
    .bind(db_uuid(user.id))
    .fetch_all(&state.pool)
    .await?;

    let status_filter = query.status.as_deref().map(|s| s.trim().to_lowercase());
    let fw_filter = query.framework.as_deref().map(|s| s.trim().to_lowercase());
    let q_filter = query
        .q
        .as_deref()
        .map(|s| s.trim().to_lowercase())
        .filter(|s| !s.is_empty());

    let mut sessions = Vec::new();
    for row in rows {
        let s = row_to_session(row)?;
        if let Some(ref st) = status_filter {
            if st != "all" && s.status.as_str() != st {
                continue;
            }
        }
        if let Some(ref fw) = fw_filter {
            if s.framework.as_str() != fw {
                continue;
            }
        }
        if let Some(ref q) = q_filter {
            if !s.title.to_lowercase().contains(q) {
                continue;
            }
        }
        sessions.push(s);
    }

    // Pinned sessions bubble first while preserving updated_at order
    sessions.sort_by(|a, b| {
        let a_pinned = a.settings.get("pinned").and_then(|v| v.as_bool()).unwrap_or(false);
        let b_pinned = b.settings.get("pinned").and_then(|v| v.as_bool()).unwrap_or(false);
        b_pinned.cmp(&a_pinned)
    });

    let total = sessions.len();
    Ok(Json(SessionListResponse { sessions, total }))
}

pub async fn create_session(
    AuthUser(user): AuthUser,
    State(state): State<AppState>,
    Json(payload): Json<SessionCreate>,
) -> Result<(StatusCode, Json<SessionPublic>), AppError> {
    let title = payload
        .title
        .map(|s| s.split_whitespace().collect::<Vec<_>>().join(" "))
        .unwrap_or_else(|| "New Conversation".to_string());
    if title.is_empty() || title.len() > 255 {
        return Err(AppError::Unprocessable("Session title cannot be empty".into()));
    }

    let model = validate_free_model_id(payload.model.as_deref(), &state.config)?;
    let template_id = payload
        .template_id
        .as_deref()
        .map(parse_uuid)
        .transpose()?;

    if let Some(tid) = template_id {
        let exists: Option<(String,)> =
            sqlx::query_as("SELECT id FROM templates WHERE id = ? LIMIT 1")
                .bind(db_uuid(tid))
                .fetch_optional(&state.pool)
                .await?;
        if exists.is_none() {
            return Err(AppError::NotFound("Template not found".into()));
        }
    }

    let framework = if template_id.is_some() {
        FrameworkType::Template
    } else {
        payload.framework.unwrap_or(FrameworkType::Freeform)
    };
    let settings_val = payload
        .settings
        .unwrap_or_else(|| Value::Object(Default::default()));
    let settings_json = serde_json::to_string(&settings_val).unwrap_or_else(|_| "{}".into());

    let id = Uuid::new_v4();
    let ts = now_iso();
    sqlx::query(
        "INSERT INTO sessions (id, user_id, title, framework, template_id, status, model, settings, created_at, updated_at) \
         VALUES (?, ?, ?, ?, ?, 'active', ?, ?, ?, ?)",
    )
    .bind(db_uuid(id))
    .bind(db_uuid(user.id))
    .bind(&title)
    .bind(framework.as_str())
    .bind(template_id.map(db_uuid))
    .bind(&model)
    .bind(&settings_json)
    .bind(&ts)
    .bind(&ts)
    .execute(&state.pool)
    .await?;

    let created = load_owned_session(&state, id, user.id).await?;
    Ok((StatusCode::CREATED, Json(created)))
}

pub async fn get_session(
    AuthUser(user): AuthUser,
    State(state): State<AppState>,
    Path(session_id): Path<String>,
) -> Result<Json<SessionPublic>, AppError> {
    let sid = parse_uuid(&session_id)?;
    let session = load_owned_session(&state, sid, user.id).await?;
    Ok(Json(session))
}

pub async fn update_session(
    AuthUser(user): AuthUser,
    State(state): State<AppState>,
    Path(session_id): Path<String>,
    Json(payload): Json<SessionUpdate>,
) -> Result<Json<SessionPublic>, AppError> {
    let sid = parse_uuid(&session_id)?;
    let existing = load_owned_session(&state, sid, user.id).await?;

    let next_title = match payload.title {
        Some(raw) => {
            let cleaned = raw.split_whitespace().collect::<Vec<_>>().join(" ");
            if cleaned.is_empty() || cleaned.len() > 255 {
                return Err(AppError::Unprocessable("Session title cannot be empty".into()));
            }
            cleaned
        }
        None => existing.title,
    };

    let next_framework = payload.framework.unwrap_or(existing.framework);
    let next_status = payload.status.unwrap_or(existing.status);
    let next_model = match payload.model {
        Some(ref m) => validate_free_model_id(Some(m), &state.config)?,
        None => existing.model,
    };

    let next_settings = match payload.settings {
        Some(patch) => {
            let mut merged = match existing.settings {
                Value::Object(map) => map,
                _ => serde_json::Map::new(),
            };
            if let Value::Object(patch_map) = patch {
                for (k, v) in patch_map {
                    merged.insert(k, v);
                }
            }
            Value::Object(merged)
        }
        None => existing.settings,
    };
    let settings_json = serde_json::to_string(&next_settings).unwrap_or_else(|_| "{}".into());

    sqlx::query(
        "UPDATE sessions SET title = ?, framework = ?, status = ?, model = ?, settings = ?, updated_at = ? \
         WHERE id = ? AND user_id = ?",
    )
    .bind(&next_title)
    .bind(next_framework.as_str())
    .bind(next_status.as_str())
    .bind(&next_model)
    .bind(&settings_json)
    .bind(now_iso())
    .bind(db_uuid(sid))
    .bind(db_uuid(user.id))
    .execute(&state.pool)
    .await?;

    let updated = load_owned_session(&state, sid, user.id).await?;
    Ok(Json(updated))
}

pub async fn delete_session(
    AuthUser(user): AuthUser,
    State(state): State<AppState>,
    Path(session_id): Path<String>,
) -> Result<Json<MessageResponse>, AppError> {
    let sid = parse_uuid(&session_id)?;
    let _ = load_owned_session(&state, sid, user.id).await?;
    sqlx::query("DELETE FROM sessions WHERE id = ? AND user_id = ?")
        .bind(db_uuid(sid))
        .bind(db_uuid(user.id))
        .execute(&state.pool)
        .await?;

    Ok(Json(MessageResponse {
        detail: "Session deleted".into(),
    }))
}
