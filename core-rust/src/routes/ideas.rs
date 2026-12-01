use axum::{
    extract::{Path, Query, State},
    http::{HeaderMap, StatusCode},
    Json,
};
use serde::Deserialize;
use serde_json::{json, Map, Value};
use std::collections::{BTreeMap, HashMap, HashSet};
use uuid::Uuid;

use crate::{
    ai::{complete_free, validate_free_model_id},
    auth::{resolve_effective_openrouter_key, AuthUser},
    db::{db_uuid, parse_uuid},
    error::AppError,
    models::{
        now_iso, parse_db_timestamp, IdeaExtractResponse, IdeaListResponse, IdeaPublic, IdeaStatus,
        MessageResponse, MindMapBranch, MindMapEdge, MindMapNode, MindMapNodeData, MindMapResponse,
    },
    prompts::{build_idea_extraction_messages, build_mindmap_clustering_messages},
    routes::sessions::load_owned_session,
    AppState,
};

#[derive(Debug, Deserialize)]
pub struct IdeaListQuery {
    pub status: Option<String>,
    pub category: Option<String>,
    pub q: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct IdeaCreate {
    pub title: String,
    pub description: Option<String>,
    pub category: Option<String>,
    #[serde(default)]
    pub tags: Vec<String>,
    pub priority: Option<i64>,
    pub status: Option<IdeaStatus>,
    pub message_id: Option<String>,
    pub parent_idea_id: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct IdeaUpdate {
    pub title: Option<String>,
    pub description: Option<String>,
    pub category: Option<String>,
    pub tags: Option<Vec<String>>,
    pub priority: Option<i64>,
    pub status: Option<IdeaStatus>,
}

#[derive(Debug, Deserialize)]
pub struct IdeaExtractRequest {
    pub message_id: Option<String>,
    pub text: Option<String>,
    pub model: Option<String>,
    pub max_ideas: Option<usize>,
}

#[derive(Debug, Deserialize)]
pub struct MindMapGenerateRequest {
    pub model: Option<String>,
    #[serde(default)]
    pub include_archived: bool,
}

type IdeaRow = (
    String,
    String,
    Option<String>,
    String,
    Option<String>,
    Option<String>,
    String,
    Option<i64>,
    String,
    Option<String>,
    String,
    String,
);

pub fn clean_tags(raw: &[String]) -> Vec<String> {
    let mut seen = HashSet::new();
    let mut out = Vec::new();
    for item in raw {
        let tag: String = item.trim().to_lowercase().chars().take(40).collect();
        if tag.is_empty() || !seen.insert(tag.clone()) {
            continue;
        }
        out.push(tag);
        if out.len() >= 10 {
            break;
        }
    }
    out
}

pub fn row_to_idea(row: IdeaRow) -> Result<IdeaPublic, AppError> {
    let (
        id,
        session_id,
        message_id,
        title,
        description,
        category,
        tags_str,
        priority,
        status,
        parent_idea_id,
        created_at,
        updated_at,
    ) = row;
    let tags: Vec<String> = serde_json::from_str(&tags_str).unwrap_or_default();
    Ok(IdeaPublic {
        id: parse_uuid(&id)?,
        session_id: parse_uuid(&session_id)?,
        message_id: message_id.as_deref().map(parse_uuid).transpose()?,
        title,
        description,
        category,
        tags,
        priority,
        status: IdeaStatus::from_db(&status),
        parent_idea_id: parent_idea_id.as_deref().map(parse_uuid).transpose()?,
        created_at: parse_db_timestamp(&created_at),
        updated_at: parse_db_timestamp(&updated_at),
    })
}

pub async fn load_session_ideas(state: &AppState, session_id: Uuid) -> Result<Vec<IdeaPublic>, AppError> {
    let rows: Vec<IdeaRow> = sqlx::query_as(
        "SELECT id, session_id, message_id, title, description, category, tags, priority, \
         status, parent_idea_id, created_at, updated_at \
         FROM ideas WHERE session_id = ? ORDER BY created_at ASC",
    )
    .bind(db_uuid(session_id))
    .fetch_all(&state.pool)
    .await?;

    rows.into_iter().map(row_to_idea).collect()
}

pub async fn load_owned_idea(
    state: &AppState,
    idea_id: Uuid,
    user_id: Uuid,
) -> Result<IdeaPublic, AppError> {
    let row: Option<IdeaRow> = sqlx::query_as(
        "SELECT i.id, i.session_id, i.message_id, i.title, i.description, i.category, \
         i.tags, i.priority, i.status, i.parent_idea_id, i.created_at, i.updated_at \
         FROM ideas i INNER JOIN sessions s ON s.id = i.session_id \
         WHERE i.id = ? AND s.user_id = ? LIMIT 1",
    )
    .bind(db_uuid(idea_id))
    .bind(db_uuid(user_id))
    .fetch_optional(&state.pool)
    .await?;

    let Some(r) = row else {
        return Err(AppError::NotFound("Idea not found".into()));
    };
    row_to_idea(r)
}

pub async fn list_ideas(
    AuthUser(user): AuthUser,
    State(state): State<AppState>,
    Path(session_id): Path<String>,
    Query(query): Query<IdeaListQuery>,
) -> Result<Json<IdeaListResponse>, AppError> {
    let sid = parse_uuid(&session_id)?;
    let _ = load_owned_session(&state, sid, user.id).await?;
    let all = load_session_ideas(&state, sid).await?;

    let status_f = query.status.as_deref().map(|s| s.trim().to_lowercase());
    let cat_f = query.category.as_deref().map(|s| s.trim().to_lowercase());
    let q_f = query
        .q
        .as_deref()
        .map(|s| s.trim().to_lowercase())
        .filter(|s| !s.is_empty());

    let ideas: Vec<IdeaPublic> = all
        .into_iter()
        .filter(|item| {
            if let Some(ref st) = status_f {
                if st != "all" && item.status.as_str() != st {
                    return false;
                }
            }
            if let Some(ref cat) = cat_f {
                if item.category.as_deref().map(str::to_lowercase).as_deref() != Some(cat.as_str())
                {
                    return false;
                }
            }
            if let Some(ref q) = q_f {
                let hay = format!(
                    "{} {} {}",
                    item.title,
                    item.description.as_deref().unwrap_or(""),
                    item.tags.join(" ")
                )
                .to_lowercase();
                if !hay.contains(q) {
                    return false;
                }
            }
            true
        })
        .collect();

    let total = ideas.len();
    Ok(Json(IdeaListResponse { ideas, total }))
}

pub async fn create_idea(
    AuthUser(user): AuthUser,
    State(state): State<AppState>,
    Path(session_id): Path<String>,
    Json(payload): Json<IdeaCreate>,
) -> Result<(StatusCode, Json<IdeaPublic>), AppError> {
    let sid = parse_uuid(&session_id)?;
    let _ = load_owned_session(&state, sid, user.id).await?;

    let title = payload.title.trim().to_string();
    if title.is_empty() || title.len() > 255 {
        return Err(AppError::Unprocessable("Idea title cannot be empty".into()));
    }
    if let Some(p) = payload.priority {
        if !(1..=5).contains(&p) {
            return Err(AppError::Unprocessable(
                "Priority must be between 1 and 5".into(),
            ));
        }
    }

    let message_id = payload
        .message_id
        .as_deref()
        .map(parse_uuid)
        .transpose()?;
    let parent_idea_id = payload
        .parent_idea_id
        .as_deref()
        .map(parse_uuid)
        .transpose()?;

    let id = Uuid::new_v4();
    let ts = now_iso();
    let tags_json = serde_json::to_string(&clean_tags(&payload.tags)).unwrap_or_else(|_| "[]".into());
    let description = payload
        .description
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty());
    let category = payload
        .category
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty());
    let status = payload.status.unwrap_or(IdeaStatus::Raw);

    sqlx::query(
        "INSERT INTO ideas (id, session_id, message_id, title, description, category, tags, priority, status, parent_idea_id, created_at, updated_at) \
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(db_uuid(id))
    .bind(db_uuid(sid))
    .bind(message_id.map(db_uuid))
    .bind(&title)
    .bind(&description)
    .bind(&category)
    .bind(&tags_json)
    .bind(payload.priority)
    .bind(status.as_str())
    .bind(parent_idea_id.map(db_uuid))
    .bind(&ts)
    .bind(&ts)
    .execute(&state.pool)
    .await?;

    let _ = sqlx::query("UPDATE sessions SET updated_at = ? WHERE id = ?")
        .bind(now_iso())
        .bind(db_uuid(sid))
        .execute(&state.pool)
        .await;

    let created = load_owned_idea(&state, id, user.id).await?;
    Ok((StatusCode::CREATED, Json(created)))
}

pub async fn update_idea(
    AuthUser(user): AuthUser,
    State(state): State<AppState>,
    Path(idea_id): Path<String>,
    Json(payload): Json<IdeaUpdate>,
) -> Result<Json<IdeaPublic>, AppError> {
    let iid = parse_uuid(&idea_id)?;
    let existing = load_owned_idea(&state, iid, user.id).await?;

    let next_title = match payload.title {
        Some(raw) => {
            let trimmed = raw.trim().to_string();
            if trimmed.is_empty() || trimmed.len() > 255 {
                return Err(AppError::Unprocessable("Idea title cannot be empty".into()));
            }
            trimmed
        }
        None => existing.title,
    };

    if let Some(p) = payload.priority {
        if !(1..=5).contains(&p) {
            return Err(AppError::Unprocessable(
                "Priority must be between 1 and 5".into(),
            ));
        }
    }

    let next_desc = match payload.description {
        Some(s) => {
            let trimmed = s.trim().to_string();
            if trimmed.is_empty() {
                None
            } else {
                Some(trimmed)
            }
        }
        None => existing.description,
    };
    let next_cat = match payload.category {
        Some(s) => {
            let trimmed = s.trim().to_string();
            if trimmed.is_empty() {
                None
            } else {
                Some(trimmed)
            }
        }
        None => existing.category,
    };
    let next_tags = payload
        .tags
        .map(|t| clean_tags(&t))
        .unwrap_or(existing.tags);
    let next_priority = payload.priority.or(existing.priority);
    let next_status = payload.status.unwrap_or(existing.status);
    let tags_json = serde_json::to_string(&next_tags).unwrap_or_else(|_| "[]".into());

    sqlx::query(
        "UPDATE ideas SET title = ?, description = ?, category = ?, tags = ?, priority = ?, status = ?, updated_at = ? \
         WHERE id = ?",
    )
    .bind(&next_title)
    .bind(&next_desc)
    .bind(&next_cat)
    .bind(&tags_json)
    .bind(next_priority)
    .bind(next_status.as_str())
    .bind(now_iso())
    .bind(db_uuid(iid))
    .execute(&state.pool)
    .await?;

    Ok(Json(load_owned_idea(&state, iid, user.id).await?))
}

pub async fn delete_idea(
    AuthUser(user): AuthUser,
    State(state): State<AppState>,
    Path(idea_id): Path<String>,
) -> Result<Json<MessageResponse>, AppError> {
    let iid = parse_uuid(&idea_id)?;
    let _ = load_owned_idea(&state, iid, user.id).await?;
    sqlx::query("DELETE FROM ideas WHERE id = ?")
        .bind(db_uuid(iid))
        .execute(&state.pool)
        .await?;
    Ok(Json(MessageResponse {
        detail: "Idea deleted".into(),
    }))
}

#[derive(Debug, Deserialize)]
struct ExtractedCandidate {
    title: String,
    #[serde(default)]
    description: Option<String>,
    #[serde(default)]
    category: Option<String>,
    #[serde(default)]
    tags: Vec<String>,
    #[serde(default)]
    priority: Option<i64>,
}

fn strip_markdown_json(raw: &str) -> &str {
    let trimmed = raw.trim();
    if let Some(start) = trimmed.find("```json") {
        let after = &trimmed[start + 7..];
        if let Some(end) = after.find("```") {
            return after[..end].trim();
        }
    }
    if let Some(start) = trimmed.find('{') {
        if let Some(end) = trimmed.rfind('}') {
            return &trimmed[start..=end];
        }
    }
    trimmed
}

fn heuristic_extract(source: &str, max_ideas: usize) -> Vec<ExtractedCandidate> {
    let mut out = Vec::new();
    for line in source.lines() {
        let trimmed = line.trim();
        let stripped = trimmed
            .trim_start_matches(|c: char| c.is_ascii_digit() || c == '.' || c == ')' || c == '-' || c == '*' || c == '•' || c == '#')
            .trim();
        if stripped.len() < 8 {
            continue;
        }
        let cleaned = stripped.replace("**", "");
        let (title, desc) = if let Some((l, r)) = cleaned.split_once(" — ").or_else(|| cleaned.split_once(": ")) {
            (l.trim().to_string(), Some(r.trim().to_string()))
        } else {
            let short: String = cleaned.split_whitespace().take(6).collect::<Vec<_>>().join(" ");
            (short, Some(cleaned))
        };
        if title.is_empty() {
            continue;
        }
        out.push(ExtractedCandidate {
            title: title.chars().take(120).collect(),
            description: desc.filter(|s| !s.is_empty()),
            category: Some("General".to_string()),
            tags: vec![],
            priority: Some(3),
        });
        if out.len() >= max_ideas {
            break;
        }
    }
    out
}

pub async fn extract_ideas(
    AuthUser(user): AuthUser,
    State(state): State<AppState>,
    Path(session_id): Path<String>,
    headers: HeaderMap,
    Json(payload): Json<IdeaExtractRequest>,
) -> Result<Json<IdeaExtractResponse>, AppError> {
    let api_key_override = resolve_effective_openrouter_key(&state, &headers, Some(user.id)).await;
    let sid = parse_uuid(&session_id)?;
    let session = load_owned_session(&state, sid, user.id).await?;
    let max_ideas = payload.max_ideas.unwrap_or(8).clamp(1, 20);

    let msg_uuid = payload.message_id.as_deref().map(parse_uuid).transpose()?;
    let source_text = if let Some(mid) = msg_uuid {
        let row: Option<(String,)> = sqlx::query_as(
            "SELECT content FROM messages WHERE id = ? AND session_id = ? LIMIT 1",
        )
        .bind(db_uuid(mid))
        .bind(db_uuid(sid))
        .fetch_optional(&state.pool)
        .await?;
        let Some((content,)) = row else {
            return Err(AppError::NotFound("Message not found in session".into()));
        };
        content
    } else if let Some(ref text) = payload.text {
        text.trim().to_string()
    } else {
        let row: Option<(String,)> = sqlx::query_as(
            "SELECT content FROM messages WHERE session_id = ? AND role = 'assistant' \
             ORDER BY order_index DESC LIMIT 1",
        )
        .bind(db_uuid(sid))
        .fetch_optional(&state.pool)
        .await?;
        row.map(|r| r.0).unwrap_or_default()
    };

    if source_text.trim().is_empty() {
        return Err(AppError::BadRequest("No brainstorm text available to extract ideas from".into()));
    }

    let model_req = validate_free_model_id(
        payload.model.as_deref().or(Some(&session.model)),
        &state.config,
    )?;

    let mut method = "heuristic".to_string();
    let mut used_model: Option<String> = None;
    let mut candidates = Vec::new();

    if api_key_override.is_some() || !state.config.openrouter_key().is_empty() {
        let msgs = build_idea_extraction_messages(&source_text, Some(&session.title), max_ideas);
        if let Ok((raw, model_name, _)) = complete_free(
            &state.http,
            &state.config,
            msgs,
            Some(&model_req),
            "general",
            0.2,
            api_key_override.as_deref(),
            None,
        )
        .await
        {
            if let Ok(parsed) = serde_json::from_str::<Value>(strip_markdown_json(&raw)) {
                if let Some(arr) = parsed.get("ideas").and_then(|v| v.as_array()) {
                    for item in arr {
                        if let Ok(c) = serde_json::from_value::<ExtractedCandidate>(item.clone()) {
                            candidates.push(c);
                        }
                    }
                    if !candidates.is_empty() {
                        method = "ai".to_string();
                        used_model = Some(model_name);
                    }
                }
            }
        }
    }

    if candidates.is_empty() {
        candidates = heuristic_extract(&source_text, max_ideas);
    }

    let existing = load_session_ideas(&state, sid).await?;
    let mut existing_titles: HashSet<String> =
        existing.iter().map(|i| i.title.trim().to_lowercase()).collect();

    let mut created = Vec::new();
    let mut skipped_duplicates = 0usize;

    for item in candidates.into_iter().take(max_ideas) {
        let title = item.title.trim().to_string();
        if title.is_empty() {
            continue;
        }
        let key = title.to_lowercase();
        if !existing_titles.insert(key) {
            skipped_duplicates += 1;
            continue;
        }
        let id = Uuid::new_v4();
        let ts = now_iso();
        let tags_json = serde_json::to_string(&clean_tags(&item.tags)).unwrap_or_else(|_| "[]".into());
        let prio = item.priority.map(|p| p.clamp(1, 5));

        sqlx::query(
            "INSERT INTO ideas (id, session_id, message_id, title, description, category, tags, priority, status, parent_idea_id, created_at, updated_at) \
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'raw', NULL, ?, ?)",
        )
        .bind(db_uuid(id))
        .bind(db_uuid(sid))
        .bind(msg_uuid.map(db_uuid))
        .bind(&title)
        .bind(&item.description)
        .bind(&item.category)
        .bind(&tags_json)
        .bind(prio)
        .bind(&ts)
        .bind(&ts)
        .execute(&state.pool)
        .await?;

        if let Ok(saved) = load_owned_idea(&state, id, user.id).await {
            created.push(saved);
        }
    }

    let created_count = created.len();
    Ok(Json(IdeaExtractResponse {
        extracted: created,
        created_count,
        skipped_duplicates,
        method,
        model: used_model,
    }))
}

fn pos(x: f64, y: f64) -> Map<String, Value> {
    let mut map = Map::new();
    map.insert("x".into(), json!(x));
    map.insert("y".into(), json!(y));
    map
}

fn build_mindmap_payload(
    session_id: Uuid,
    topic: &str,
    framework: crate::models::FrameworkType,
    ideas: Vec<IdeaPublic>,
    method: &str,
    model: Option<String>,
) -> MindMapResponse {
    let mut grouped: BTreeMap<String, Vec<IdeaPublic>> = BTreeMap::new();
    let mut child_counts: HashMap<Uuid, usize> = HashMap::new();
    for item in &ideas {
        if let Some(pid) = item.parent_idea_id {
            *child_counts.entry(pid).or_insert(0) += 1;
        }
    }
    for item in &ideas {
        let label = item
            .category
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .unwrap_or("General")
            .to_string();
        grouped.entry(label).or_default().push(item.clone());
    }

    let mut nodes = vec![MindMapNode {
        id: "topic-root".into(),
        node_type: "topicNode".into(),
        position: pos(0.0, 0.0),
        data: MindMapNodeData {
            kind: "topic".into(),
            label: topic.to_string(),
            description: None,
            category: None,
            status: None,
            priority: None,
            tags: vec![],
            idea_id: None,
            parent_idea_id: None,
            child_count: 0,
            idea_count: ideas.len(),
        },
    }];
    let mut edges = Vec::new();
    let mut branches = Vec::new();

    let mut y_cursor = 0.0_f64;
    for (b_idx, (label, branch_ideas)) in grouped.into_iter().enumerate() {
        let branch_id = format!("branch-{}", b_idx + 1);
        let branch_y = y_cursor;
        nodes.push(MindMapNode {
            id: branch_id.clone(),
            node_type: "branchNode".into(),
            position: pos(340.0, branch_y),
            data: MindMapNodeData {
                kind: "branch".into(),
                label: label.clone(),
                description: None,
                category: Some(label.clone()),
                status: None,
                priority: None,
                tags: vec![],
                idea_id: None,
                parent_idea_id: None,
                child_count: 0,
                idea_count: branch_ideas.len(),
            },
        });
        edges.push(MindMapEdge {
            id: format!("e-topic-{branch_id}"),
            source: "topic-root".into(),
            target: branch_id.clone(),
            kind: "topic-branch".into(),
            animated: false,
        });

        for (i_idx, idea) in branch_ideas.iter().enumerate() {
            let idea_node_id = format!("idea-{}", idea.id);
            let x_pos = if idea.parent_idea_id.is_some() { 1020.0 } else { 680.0 };
            let y_pos = y_cursor + (i_idx as f64) * 140.0;

            nodes.push(MindMapNode {
                id: idea_node_id.clone(),
                node_type: "ideaNode".into(),
                position: pos(x_pos, y_pos),
                data: MindMapNodeData {
                    kind: "idea".into(),
                    label: idea.title.clone(),
                    description: idea.description.clone(),
                    category: idea.category.clone(),
                    status: Some(idea.status),
                    priority: idea.priority,
                    tags: idea.tags.clone(),
                    idea_id: Some(idea.id),
                    parent_idea_id: idea.parent_idea_id,
                    child_count: *child_counts.get(&idea.id).unwrap_or(&0),
                    idea_count: 0,
                },
            });

            if let Some(pid) = idea.parent_idea_id {
                edges.push(MindMapEdge {
                    id: format!("e-ref-{pid}-{}", idea.id),
                    source: format!("idea-{pid}"),
                    target: idea_node_id,
                    kind: "idea-refinement".into(),
                    animated: true,
                });
            } else {
                edges.push(MindMapEdge {
                    id: format!("e-{branch_id}-{}", idea.id),
                    source: branch_id.clone(),
                    target: idea_node_id,
                    kind: "branch-idea".into(),
                    animated: false,
                });
            }
        }

        y_cursor += (branch_ideas.len().max(1) as f64) * 160.0;
        branches.push(MindMapBranch {
            id: branch_id,
            label,
            ideas: branch_ideas,
        });
    }

    MindMapResponse {
        session_id,
        topic: topic.to_string(),
        framework,
        total_ideas: ideas.len(),
        method: method.to_string(),
        model,
        branches,
        nodes,
        edges,
    }
}

pub async fn get_mindmap(
    AuthUser(user): AuthUser,
    State(state): State<AppState>,
    Path(session_id): Path<String>,
) -> Result<Json<MindMapResponse>, AppError> {
    let sid = parse_uuid(&session_id)?;
    let session = load_owned_session(&state, sid, user.id).await?;
    let ideas: Vec<IdeaPublic> = load_session_ideas(&state, sid)
        .await?
        .into_iter()
        .filter(|i| i.status != IdeaStatus::Archived)
        .collect();

    Ok(Json(build_mindmap_payload(
        sid,
        &session.title,
        session.framework,
        ideas,
        "structured",
        None,
    )))
}

pub async fn organize_mindmap_ai(
    AuthUser(user): AuthUser,
    State(state): State<AppState>,
    Path(session_id): Path<String>,
    headers: HeaderMap,
    Json(payload): Json<MindMapGenerateRequest>,
) -> Result<Json<MindMapResponse>, AppError> {
    let api_key_override = resolve_effective_openrouter_key(&state, &headers, Some(user.id)).await;
    let sid = parse_uuid(&session_id)?;
    let session = load_owned_session(&state, sid, user.id).await?;
    let mut ideas: Vec<IdeaPublic> = load_session_ideas(&state, sid)
        .await?
        .into_iter()
        .filter(|i| payload.include_archived || i.status != IdeaStatus::Archived)
        .collect();

    if ideas.is_empty() || (api_key_override.is_none() && state.config.openrouter_key().is_empty()) {
        return Ok(Json(build_mindmap_payload(
            sid,
            &session.title,
            session.framework,
            ideas,
            "structured",
            None,
        )));
    }

    let model_req = validate_free_model_id(
        payload.model.as_deref().or(Some(&session.model)),
        &state.config,
    )?;
    let msgs = build_mindmap_clustering_messages(&session.title, &ideas);
    let mut topic = session.title.clone();
    let mut method = "structured";
    let mut used_model = None;

    if let Ok((raw, m_name, _)) = complete_free(
        &state.http,
        &state.config,
        msgs,
        Some(&model_req),
        "general",
        0.3,
        api_key_override.as_deref(),
        None,
    )
    .await
    {
        if let Ok(parsed) = serde_json::from_str::<Value>(strip_markdown_json(&raw)) {
            if let Some(t) = parsed.get("topic").and_then(|v| v.as_str()) {
                if !t.trim().is_empty() {
                    topic = t.trim().to_string();
                }
            }
            if let Some(branches) = parsed.get("branches").and_then(|v| v.as_array()) {
                for br in branches {
                    let Some(label) = br.get("label").and_then(|v| v.as_str()) else {
                        continue;
                    };
                    let Some(ids) = br.get("idea_ids").and_then(|v| v.as_array()) else {
                        continue;
                    };
                    for id_val in ids {
                        if let Some(id_str) = id_val.as_str() {
                            if let Ok(uid) = parse_uuid(id_str) {
                                if let Some(idea) = ideas.iter_mut().find(|i| i.id == uid) {
                                    idea.category = Some(label.trim().to_string());
                                    let _ = sqlx::query(
                                        "UPDATE ideas SET category = ?, updated_at = ? WHERE id = ?",
                                    )
                                    .bind(label.trim())
                                    .bind(now_iso())
                                    .bind(db_uuid(uid))
                                    .execute(&state.pool)
                                    .await;
                                }
                            }
                        }
                    }
                }
                method = "ai";
                used_model = Some(m_name);
            }
        }
    }

    Ok(Json(build_mindmap_payload(
        sid,
        &topic,
        session.framework,
        ideas,
        method,
        used_model,
    )))
}
