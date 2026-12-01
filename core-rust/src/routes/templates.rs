use axum::{
    extract::{Path, Query, State},
    http::StatusCode,
    Json,
};
use serde::Deserialize;
use uuid::Uuid;

use crate::{
    auth::AuthUser,
    db::{db_uuid, parse_uuid},
    error::AppError,
    models::{now_iso, parse_db_timestamp, MessageResponse, TemplateListResponse, TemplatePublic, TemplateStepSchema},
    AppState,
};

#[derive(Debug, Deserialize)]
pub struct TemplateQuery {
    pub category: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct TemplateCreate {
    pub name: String,
    pub description: Option<String>,
    pub category: Option<String>,
    pub system_prompt: String,
    pub steps: Option<Vec<TemplateStepSchema>>,
}

type TemplateRow = (
    String,
    String,
    Option<String>,
    Option<String>,
    String,
    Option<String>,
    i64,
    String,
);

pub fn row_to_template(row: TemplateRow) -> Result<TemplatePublic, AppError> {
    let (id, name, description, category, system_prompt, steps_str, is_built_in, created_at) = row;
    let steps: Option<Vec<TemplateStepSchema>> = steps_str
        .as_deref()
        .and_then(|s| serde_json::from_str(s).ok());
    Ok(TemplatePublic {
        id: parse_uuid(&id)?,
        name,
        description,
        category,
        system_prompt,
        steps,
        is_built_in: is_built_in != 0,
        created_at: parse_db_timestamp(&created_at),
    })
}

pub async fn list_templates(
    _user: AuthUser,
    State(state): State<AppState>,
    Query(query): Query<TemplateQuery>,
) -> Result<Json<TemplateListResponse>, AppError> {
    let rows: Vec<TemplateRow> = sqlx::query_as(
        "SELECT id, name, description, category, system_prompt, steps, is_built_in, created_at \
         FROM templates ORDER BY is_built_in DESC, created_at ASC",
    )
    .fetch_all(&state.pool)
    .await?;

    let filter = query
        .category
        .as_deref()
        .map(|s| s.trim().to_lowercase())
        .filter(|s| !s.is_empty());

    let mut templates = Vec::new();
    for row in rows {
        let tpl = row_to_template(row)?;
        if let Some(ref cat) = filter {
            if tpl.category.as_deref().map(str::to_lowercase).as_deref() != Some(cat.as_str()) {
                continue;
            }
        }
        templates.push(tpl);
    }

    let total = templates.len();
    Ok(Json(TemplateListResponse { templates, total }))
}

pub async fn create_template(
    _user: AuthUser,
    State(state): State<AppState>,
    Json(payload): Json<TemplateCreate>,
) -> Result<(StatusCode, Json<TemplatePublic>), AppError> {
    let name: String = payload.name.split_whitespace().collect::<Vec<_>>().join(" ");
    if name.is_empty() || name.len() > 255 {
        return Err(AppError::Unprocessable("Template name cannot be empty".into()));
    }
    let system_prompt = payload.system_prompt.trim().to_string();
    if system_prompt.is_empty() || system_prompt.len() > 8000 {
        return Err(AppError::Unprocessable("System prompt cannot be empty".into()));
    }

    let dup: Option<(String,)> =
        sqlx::query_as("SELECT id FROM templates WHERE LOWER(name) = LOWER(?) LIMIT 1")
            .bind(&name)
            .fetch_optional(&state.pool)
            .await?;
    if dup.is_some() {
        return Err(AppError::Conflict("A template with this name already exists".into()));
    }

    let id = Uuid::new_v4();
    let description = payload
        .description
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty());
    let category = payload
        .category
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .or_else(|| Some("custom".to_string()));
    let steps_json = payload
        .steps
        .as_ref()
        .and_then(|s| serde_json::to_string(s).ok());
    let ts = now_iso();

    sqlx::query(
        "INSERT INTO templates (id, name, description, category, system_prompt, steps, is_built_in, created_at) \
         VALUES (?, ?, ?, ?, ?, ?, 0, ?)",
    )
    .bind(db_uuid(id))
    .bind(&name)
    .bind(&description)
    .bind(&category)
    .bind(&system_prompt)
    .bind(&steps_json)
    .bind(&ts)
    .execute(&state.pool)
    .await?;

    let row: TemplateRow = sqlx::query_as(
        "SELECT id, name, description, category, system_prompt, steps, is_built_in, created_at \
         FROM templates WHERE id = ? LIMIT 1",
    )
    .bind(db_uuid(id))
    .fetch_one(&state.pool)
    .await?;

    Ok((StatusCode::CREATED, Json(row_to_template(row)?)))
}

pub async fn delete_template(
    _user: AuthUser,
    State(state): State<AppState>,
    Path(template_id): Path<String>,
) -> Result<Json<MessageResponse>, AppError> {
    let tid = parse_uuid(&template_id)?;
    let row: Option<(i64,)> =
        sqlx::query_as("SELECT is_built_in FROM templates WHERE id = ? LIMIT 1")
            .bind(db_uuid(tid))
            .fetch_optional(&state.pool)
            .await?;

    let Some((is_built_in,)) = row else {
        return Err(AppError::NotFound("Template not found".into()));
    };
    if is_built_in != 0 {
        return Err(AppError::BadRequest(
            "Built-in templates cannot be deleted".into(),
        ));
    }

    sqlx::query("DELETE FROM templates WHERE id = ?")
        .bind(db_uuid(tid))
        .execute(&state.pool)
        .await?;

    Ok(Json(MessageResponse {
        detail: "Template deleted".into(),
    }))
}
