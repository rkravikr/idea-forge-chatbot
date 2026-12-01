use axum::{
    extract::{Path, State},
    http::HeaderMap,
    response::sse::{Event, KeepAlive, Sse},
    Json,
};
use futures_util::stream::Stream;
use serde::Deserialize;
use serde_json::{json, Value};
use std::convert::Infallible;
use uuid::Uuid;

use crate::{
    ai::{
        complete_free, derive_concise_session_title, generate_session_title, spawn_free_stream,
        validate_free_model_id, StreamEvent,
    },
    auth::{resolve_effective_openrouter_key, AuthUser},
    db::{db_uuid, parse_uuid},
    error::AppError,
    models::{
        now_iso, parse_db_timestamp, ChatRefineResponse, FrameworkType, MessagePublic,
        MessageRole, SessionMessagesResponse,
    },
    prompts::{
        build_brainstorm_plan, build_refinement_messages, refinement_spec, resolve_scamper_step,
        resolve_thinking_hat,
    },
    routes::ideas::{clean_tags, load_owned_idea},
    routes::sessions::load_owned_session,
    routes::templates::row_to_template,
    AppState,
};

#[derive(Debug, Deserialize)]
pub struct ChatStreamRequest {
    pub session_id: Option<String>,
    pub template_id: Option<String>,
    pub template_step: Option<i32>,
    pub framework: Option<FrameworkType>,
    pub framework_step: Option<Value>,
    pub mode: Option<String>,
    pub message: String,
    pub model: Option<String>,
    pub temperature: Option<f32>,
}

#[derive(Debug, Deserialize)]
pub struct ChatRefineRequest {
    pub action: String,
    pub idea_ids: Vec<String>,
    pub instructions: Option<String>,
    pub model: Option<String>,
    pub create_child_card: Option<bool>,
}

type MessageRow = (String, String, String, String, String, i64, String);

pub fn row_to_message(row: MessageRow) -> Result<MessagePublic, AppError> {
    let (id, session_id, role, content, meta_str, order_index, created_at) = row;
    let metadata = serde_json::from_str(&meta_str)
        .unwrap_or_else(|_| Value::Object(Default::default()));
    Ok(MessagePublic {
        id: parse_uuid(&id)?,
        session_id: parse_uuid(&session_id)?,
        role: MessageRole::from_db(&role),
        content,
        metadata,
        order_index,
        created_at: parse_db_timestamp(&created_at),
    })
}

pub async fn load_session_messages(
    state: &AppState,
    session_id: Uuid,
) -> Result<Vec<MessagePublic>, AppError> {
    let rows: Vec<MessageRow> = sqlx::query_as(
        "SELECT id, session_id, role, content, metadata, order_index, created_at \
         FROM messages WHERE session_id = ? ORDER BY order_index ASC, created_at ASC",
    )
    .bind(db_uuid(session_id))
    .fetch_all(&state.pool)
    .await?;
    rows.into_iter().map(row_to_message).collect()
}

pub async fn get_session_messages(
    AuthUser(user): AuthUser,
    State(state): State<AppState>,
    Path(session_id): Path<String>,
) -> Result<Json<SessionMessagesResponse>, AppError> {
    let sid = parse_uuid(&session_id)?;
    let session = load_owned_session(&state, sid, user.id).await?;
    let messages = load_session_messages(&state, sid).await?;

    let mut template_name = None;
    let mut template_steps = None;
    if let Some(tid) = session.template_id {
        let row: Option<(String, String, Option<String>, Option<String>, String, Option<String>, i64, String)> =
            sqlx::query_as(
                "SELECT id, name, description, category, system_prompt, steps, is_built_in, created_at \
                 FROM templates WHERE id = ? LIMIT 1",
            )
            .bind(db_uuid(tid))
            .fetch_optional(&state.pool)
            .await?;
        if let Some(r) = row {
            let tpl = row_to_template(r)?;
            template_name = Some(tpl.name);
            template_steps = tpl.steps;
        }
    }

    Ok(Json(SessionMessagesResponse {
        session_id: sid,
        title: session.title,
        framework: session.framework,
        template_id: session.template_id,
        template_name,
        template_steps,
        settings: session.settings,
        model: session.model,
        messages,
    }))
}

fn is_placeholder_title(title: &str, template_id: Option<Uuid>) -> bool {
    let lower = title.trim().to_lowercase();
    if matches!(
        lower.as_str(),
        "new conversation"
            | "new brainstorm"
            | "untitled brainstorm"
            | "brainstorming session"
            | "freeform brainstorm"
            | "scamper brainstorm"
            | "six thinking hats"
            | "idea shower session"
    ) {
        return true;
    }
    // If started from a template without an explicit custom `: topic`, let first prompt name it.
    template_id.is_some() && !title.contains(':')
}

pub async fn stream_chat(
    AuthUser(user): AuthUser,
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<ChatStreamRequest>,
) -> Result<Sse<impl Stream<Item = Result<Event, Infallible>>>, AppError> {
    let api_key_override = resolve_effective_openrouter_key(&state, &headers, Some(user.id)).await;
    let clean_message = payload.message.trim().to_string();
    if clean_message.is_empty() || clean_message.len() > 16_000 {
        return Err(AppError::Unprocessable("Message cannot be empty".into()));
    }

    let requested_model = validate_free_model_id(payload.model.as_deref(), &state.config)?;
    let step_override_str = payload.framework_step.as_ref().and_then(|v| {
        v.as_str()
            .map(str::to_string)
            .or_else(|| v.as_i64().map(|n| n.to_string()))
    });

    let should_auto_title: bool;
    let session = if let Some(ref sid_raw) = payload.session_id {
        let sid = parse_uuid(sid_raw)?;
        let existing = load_owned_session(&state, sid, user.id).await?;
        let prior_msg_count: i64 = sqlx::query_scalar(
            "SELECT COUNT(*) FROM messages WHERE session_id = ?",
        )
        .bind(db_uuid(sid))
        .fetch_one(&state.pool)
        .await?;
        should_auto_title = prior_msg_count == 0
            && is_placeholder_title(&existing.title, existing.template_id);
        let next_title = if should_auto_title {
            derive_concise_session_title(&clean_message)
        } else {
            existing.title.clone()
        };
        let mut settings_map = match existing.settings.clone() {
            Value::Object(m) => m,
            _ => serde_json::Map::new(),
        };
        let mut next_framework = payload.framework.unwrap_or(existing.framework);

        if let Some(ref mode) = payload.mode {
            if mode.trim().eq_ignore_ascii_case("shower") {
                next_framework = FrameworkType::Freeform;
                settings_map.insert("mode".into(), Value::String("shower".into()));
            } else {
                settings_map.remove("mode");
            }
        }
        if let Some(t_step) = payload.template_step {
            settings_map.insert("template_step".into(), json!(t_step));
        }
        if let Some(ref f_step) = step_override_str {
            match next_framework {
                FrameworkType::Scamper => {
                    settings_map.insert(
                        "scamper_step".into(),
                        Value::String(resolve_scamper_step(Some(f_step)).key.into()),
                    );
                }
                FrameworkType::Sixhats => {
                    settings_map.insert(
                        "hat".into(),
                        Value::String(resolve_thinking_hat(Some(f_step)).id.into()),
                    );
                }
                _ => {}
            }
        }

        let settings_val = Value::Object(settings_map);
        let settings_json = serde_json::to_string(&settings_val).unwrap_or_else(|_| "{}".into());
        sqlx::query("UPDATE sessions SET title = ?, framework = ?, model = ?, settings = ?, updated_at = ? WHERE id = ?")
            .bind(&next_title)
            .bind(next_framework.as_str())
            .bind(&requested_model)
            .bind(&settings_json)
            .bind(now_iso())
            .bind(db_uuid(sid))
            .execute(&state.pool)
            .await?;

        load_owned_session(&state, sid, user.id).await?
    } else {
        should_auto_title = true;
        let tid = payload.template_id.as_deref().map(parse_uuid).transpose()?;
        let mut framework = payload.framework.unwrap_or(FrameworkType::Freeform);
        let mut settings_map = serde_json::Map::new();

        if let Some(t) = tid {
            let exists: Option<(String,)> =
                sqlx::query_as("SELECT id FROM templates WHERE id = ? LIMIT 1")
                    .bind(db_uuid(t))
                    .fetch_optional(&state.pool)
                    .await?;
            if exists.is_none() {
                return Err(AppError::NotFound("Template not found".into()));
            }
            framework = FrameworkType::Template;
            if let Some(ts) = payload.template_step {
                settings_map.insert("template_step".into(), json!(ts));
            }
        } else if payload
            .mode
            .as_deref()
            .is_some_and(|m| m.trim().eq_ignore_ascii_case("shower"))
        {
            framework = FrameworkType::Freeform;
            settings_map.insert("mode".into(), Value::String("shower".into()));
        } else if framework == FrameworkType::Scamper {
            settings_map.insert(
                "scamper_step".into(),
                Value::String(resolve_scamper_step(step_override_str.as_deref()).key.into()),
            );
        } else if framework == FrameworkType::Sixhats {
            settings_map.insert(
                "hat".into(),
                Value::String(resolve_thinking_hat(step_override_str.as_deref()).id.into()),
            );
        }

        let sid = Uuid::new_v4();
        let ts = now_iso();
        let title = derive_concise_session_title(&clean_message);
        let settings_json = serde_json::to_string(&Value::Object(settings_map))
            .unwrap_or_else(|_| "{}".into());

        sqlx::query(
            "INSERT INTO sessions (id, user_id, title, framework, template_id, status, model, settings, created_at, updated_at) \
             VALUES (?, ?, ?, ?, ?, 'active', ?, ?, ?, ?)",
        )
        .bind(db_uuid(sid))
        .bind(db_uuid(user.id))
        .bind(&title)
        .bind(framework.as_str())
        .bind(tid.map(db_uuid))
        .bind(&requested_model)
        .bind(&settings_json)
        .bind(&ts)
        .bind(&ts)
        .execute(&state.pool)
        .await?;

        load_owned_session(&state, sid, user.id).await?
    };

    let max_order: i64 = sqlx::query_scalar(
        "SELECT COALESCE(MAX(order_index), 0) FROM messages WHERE session_id = ?",
    )
    .bind(db_uuid(session.id))
    .fetch_one(&state.pool)
    .await?;
    let user_order = max_order + 1;
    let user_msg_id = Uuid::new_v4();

    sqlx::query(
        "INSERT INTO messages (id, session_id, role, content, metadata, order_index, created_at) \
         VALUES (?, ?, 'user', ?, ?, ?, ?)",
    )
    .bind(db_uuid(user_msg_id))
    .bind(db_uuid(session.id))
    .bind(&clean_message)
    .bind(json!({ "requested_model": session.model }).to_string())
    .bind(user_order)
    .bind(now_iso())
    .execute(&state.pool)
    .await?;

    let history = load_session_messages(&state, session.id).await?;
    let recent_start = history.len().saturating_sub(30);
    let recent = &history[recent_start..];

    let template_loaded = if let Some(tid) = session.template_id {
        let row: Option<(String, String, Option<String>, Option<String>, String, Option<String>, i64, String)> =
            sqlx::query_as(
                "SELECT id, name, description, category, system_prompt, steps, is_built_in, created_at \
                 FROM templates WHERE id = ? LIMIT 1",
            )
            .bind(db_uuid(tid))
            .fetch_optional(&state.pool)
            .await?;
        row.and_then(|r| row_to_template(r).ok())
    } else {
        None
    };

    let plan = build_brainstorm_plan(
        &state.config.app_name,
        &session.title,
        session.framework,
        &session.settings,
        template_loaded.as_ref().map(|t| {
            (
                t.name.as_str(),
                t.category.as_deref(),
                t.system_prompt.as_str(),
                t.steps.as_deref().unwrap_or(&[]),
            )
        }),
        step_override_str.as_deref(),
        payload.template_step,
        payload.mode.as_deref(),
        payload.temperature,
    );

    let mut ai_messages = vec![("system".to_string(), plan.system_prompt.clone())];
    for m in recent {
        ai_messages.push((m.role.as_str().to_string(), m.content.clone()));
    }

    let mut rx = spawn_free_stream(
        state.http.clone(),
        state.config.clone(),
        ai_messages,
        Some(requested_model.clone()),
        plan.task_type,
        plan.temperature,
        api_key_override.as_deref(),
    )?;

    let session_id = session.id;
    let initial_title = session.title.clone();
    let plan_metadata = plan.metadata.clone();

    let stream = async_stream::stream! {
        let initial_meta = json!({
            "session_id": session_id,
            "session_title": initial_title,
            "user_message_id": user_msg_id,
            "model": requested_model,
            "fallback_used": false,
        });
        yield Ok::<Event, Infallible>(Event::default().event("meta").data(initial_meta.to_string()));

        let mut chunks = Vec::new();
        let mut resolved_model = requested_model.clone();
        let mut fallback_used = false;

        while let Some(ev) = rx.recv().await {
            match ev {
                StreamEvent::Meta { model, fallback_used: fb } => {
                    resolved_model = model;
                    fallback_used = fb;
                    let meta = json!({
                        "session_id": session_id,
                        "session_title": initial_title,
                        "user_message_id": user_msg_id,
                        "model": resolved_model,
                        "fallback_used": fallback_used,
                    });
                    yield Ok(Event::default().event("meta").data(meta.to_string()));
                }
                StreamEvent::Token(delta) => {
                    chunks.push(delta.clone());
                    yield Ok(Event::default().event("token").data(json!({ "content": delta }).to_string()));
                }
                StreamEvent::Error(detail) => {
                    yield Ok(Event::default().event("error").data(json!({ "detail": detail }).to_string()));
                    return;
                }
            }
        }

        let assistant_text = chunks.join("").trim().to_string();
        if assistant_text.is_empty() {
            yield Ok(Event::default().event("error").data(json!({ "detail": "AI returned an empty response." }).to_string()));
            return;
        }

        let assistant_msg_id = Uuid::new_v4();
        let mut meta_obj = match plan_metadata {
            Value::Object(m) => m,
            _ => serde_json::Map::new(),
        };
        meta_obj.insert("model".into(), Value::String(resolved_model.clone()));
        meta_obj.insert("fallback_used".into(), json!(fallback_used));

        let _ = sqlx::query(
            "INSERT INTO messages (id, session_id, role, content, metadata, order_index, created_at) \
             VALUES (?, ?, 'assistant', ?, ?, ?, ?)",
        )
        .bind(db_uuid(assistant_msg_id))
        .bind(db_uuid(session_id))
        .bind(&assistant_text)
        .bind(Value::Object(meta_obj).to_string())
        .bind(user_order + 1)
        .bind(now_iso())
        .execute(&state.pool)
        .await;

        let mut final_title = initial_title;
        if should_auto_title {
            if let Some(ai_title) = generate_session_title(
                &state.http,
                &state.config,
                &clean_message,
                &assistant_text,
                Some(&resolved_model),
                api_key_override.as_deref(),
            ).await {
                final_title = ai_title;
                let _ = sqlx::query("UPDATE sessions SET title = ?, updated_at = ? WHERE id = ?")
                    .bind(&final_title)
                    .bind(now_iso())
                    .bind(db_uuid(session_id))
                    .execute(&state.pool)
                    .await;
            }
        }

        let done_payload = json!({
            "session_id": session_id,
            "session_title": final_title,
            "user_message_id": user_msg_id,
            "assistant_message_id": assistant_msg_id,
            "model": resolved_model,
            "fallback_used": fallback_used,
        });
        yield Ok(Event::default().event("done").data(done_payload.to_string()));
    };

    Ok(Sse::new(stream).keep_alive(KeepAlive::default()))
}

pub async fn refine_ideas(
    AuthUser(user): AuthUser,
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<ChatRefineRequest>,
) -> Result<Json<ChatRefineResponse>, AppError> {
    let api_key_override = resolve_effective_openrouter_key(&state, &headers, Some(user.id)).await;
    let Some((label, temp, task_type, instruction)) = refinement_spec(&payload.action) else {
        return Err(AppError::Unprocessable("Invalid refinement action".into()));
    };
    if payload.idea_ids.is_empty() || payload.idea_ids.len() > 6 {
        return Err(AppError::Unprocessable(
            "Provide between 1 and 6 idea ids".into(),
        ));
    }

    let mut ideas = Vec::new();
    for raw_id in &payload.idea_ids {
        let iid = parse_uuid(raw_id)?;
        ideas.push(load_owned_idea(&state, iid, user.id).await?);
    }

    let session_id = ideas[0].session_id;
    let session = load_owned_session(&state, session_id, user.id).await?;
    let model_req = validate_free_model_id(
        payload.model.as_deref().or(Some(&session.model)),
        &state.config,
    )?;

    let msgs = build_refinement_messages(
        &payload.action,
        instruction,
        &ideas,
        Some(&session.title),
        payload.instructions.as_deref(),
    );

    let (raw_output, resolved_model, fallback_used) = complete_free(
        &state.http,
        &state.config,
        msgs,
        Some(&model_req),
        task_type,
        temp,
        api_key_override.as_deref(),
        None,
    )
    .await?;

    // Extract optional trailing ```json card block
    let mut analysis = raw_output.clone();
    let mut parsed_card: Option<Value> = None;
    if let Some(start) = raw_output.rfind("```json") {
        let after = &raw_output[start + 7..];
        if let Some(end) = after.find("```") {
            let json_block = after[..end].trim();
            if let Ok(v) = serde_json::from_str::<Value>(json_block) {
                parsed_card = Some(v);
                analysis = raw_output[..start].trim().to_string();
            }
        }
    }

    let max_order: i64 = sqlx::query_scalar(
        "SELECT COALESCE(MAX(order_index), 0) FROM messages WHERE session_id = ?",
    )
    .bind(db_uuid(session_id))
    .fetch_one(&state.pool)
    .await?;

    let msg_id = Uuid::new_v4();
    sqlx::query(
        "INSERT INTO messages (id, session_id, role, content, metadata, order_index, created_at) \
         VALUES (?, ?, 'assistant', ?, ?, ?, ?)",
    )
    .bind(db_uuid(msg_id))
    .bind(db_uuid(session_id))
    .bind(&analysis)
    .bind(json!({ "refinement_action": payload.action, "model": resolved_model }).to_string())
    .bind(max_order + 1)
    .bind(now_iso())
    .execute(&state.pool)
    .await?;

    let create_child = payload.create_child_card.unwrap_or(true);
    let refined_idea = if create_child {
        let child_id = Uuid::new_v4();
        let child_title = parsed_card
            .as_ref()
            .and_then(|c| c.get("title").and_then(|v| v.as_str()))
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty())
            .unwrap_or_else(|| format!("{}: {}", label, ideas[0].title));
        let child_desc = parsed_card
            .as_ref()
            .and_then(|c| c.get("description").and_then(|v| v.as_str()))
            .map(|s| s.trim().to_string())
            .or_else(|| Some(analysis.chars().take(280).collect()));
        let child_cat = parsed_card
            .as_ref()
            .and_then(|c| c.get("category").and_then(|v| v.as_str()))
            .map(|s| s.trim().to_string())
            .or_else(|| ideas[0].category.clone());
        let child_tags: Vec<String> = parsed_card
            .as_ref()
            .and_then(|c| c.get("tags").and_then(|v| v.as_array()))
            .map(|arr| {
                clean_tags(
                    &arr.iter()
                        .filter_map(|v| v.as_str().map(String::from))
                        .collect::<Vec<_>>(),
                )
            })
            .unwrap_or_default();
        let child_prio = parsed_card
            .as_ref()
            .and_then(|c| c.get("priority").and_then(|v| v.as_i64()))
            .map(|n| n.clamp(1, 5))
            .or(ideas[0].priority);
        let ts = now_iso();

        sqlx::query(
            "INSERT INTO ideas (id, session_id, message_id, title, description, category, tags, priority, status, parent_idea_id, created_at, updated_at) \
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'refined', ?, ?, ?)",
        )
        .bind(db_uuid(child_id))
        .bind(db_uuid(session_id))
        .bind(db_uuid(msg_id))
        .bind(&child_title)
        .bind(&child_desc)
        .bind(&child_cat)
        .bind(serde_json::to_string(&child_tags).unwrap_or_else(|_| "[]".into()))
        .bind(child_prio)
        .bind(db_uuid(ideas[0].id))
        .bind(&ts)
        .bind(&ts)
        .execute(&state.pool)
        .await?;

        load_owned_idea(&state, child_id, user.id).await.ok()
    } else {
        None
    };

    Ok(Json(ChatRefineResponse {
        action: payload.action,
        session_id,
        model: resolved_model,
        fallback_used,
        analysis,
        message_id: msg_id,
        refined_idea,
        parent_idea_ids: ideas.iter().map(|i| i.id).collect(),
    }))
}
