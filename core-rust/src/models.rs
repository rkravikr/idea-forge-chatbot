use chrono::{DateTime, NaiveDateTime, Utc};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use uuid::Uuid;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum FrameworkType {
    Freeform,
    Scamper,
    Sixhats,
    Template,
}

impl FrameworkType {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Freeform => "freeform",
            Self::Scamper => "scamper",
            Self::Sixhats => "sixhats",
            Self::Template => "template",
        }
    }

    pub fn from_db(raw: &str) -> Self {
        match raw.trim().to_lowercase().as_str() {
            "scamper" => Self::Scamper,
            "sixhats" => Self::Sixhats,
            "template" => Self::Template,
            _ => Self::Freeform,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum SessionStatus {
    Active,
    Archived,
}

impl SessionStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Active => "active",
            Self::Archived => "archived",
        }
    }

    pub fn from_db(raw: &str) -> Self {
        match raw.trim().to_lowercase().as_str() {
            "archived" => Self::Archived,
            _ => Self::Active,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum MessageRole {
    User,
    Assistant,
    System,
}

impl MessageRole {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::User => "user",
            Self::Assistant => "assistant",
            Self::System => "system",
        }
    }

    pub fn from_db(raw: &str) -> Self {
        match raw.trim().to_lowercase().as_str() {
            "assistant" => Self::Assistant,
            "system" => Self::System,
            _ => Self::User,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum IdeaStatus {
    Raw,
    Refined,
    Actionable,
    Archived,
}

impl IdeaStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Raw => "raw",
            Self::Refined => "refined",
            Self::Actionable => "actionable",
            Self::Archived => "archived",
        }
    }

    pub fn from_db(raw: &str) -> Self {
        match raw.trim().to_lowercase().as_str() {
            "refined" => Self::Refined,
            "actionable" => Self::Actionable,
            "archived" => Self::Archived,
            _ => Self::Raw,
        }
    }

    pub fn label(&self) -> &'static str {
        match self {
            Self::Actionable => "Actionable",
            Self::Refined => "Refined",
            Self::Raw => "Raw",
            Self::Archived => "Archived",
        }
    }
}

#[derive(Debug, Clone, Serialize)]
pub struct HealthResponse {
    pub status: String,
    pub app: String,
    pub environment: String,
    pub database: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct UserPublic {
    pub id: Uuid,
    pub name: String,
    pub email: String,
    pub avatar_url: Option<String>,
    pub settings: Value,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize)]
pub struct AuthResponse {
    pub user: UserPublic,
    pub access_token: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct MessageResponse {
    pub detail: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TemplateStepSchema {
    pub step: i32,
    pub title: String,
    pub prompt: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct TemplatePublic {
    pub id: Uuid,
    pub name: String,
    pub description: Option<String>,
    pub category: Option<String>,
    pub system_prompt: String,
    pub steps: Option<Vec<TemplateStepSchema>>,
    pub is_built_in: bool,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize)]
pub struct TemplateListResponse {
    pub templates: Vec<TemplatePublic>,
    pub total: usize,
}

#[derive(Debug, Clone, Serialize)]
pub struct SessionPublic {
    pub id: Uuid,
    pub user_id: Uuid,
    pub title: String,
    pub framework: FrameworkType,
    pub template_id: Option<Uuid>,
    pub status: SessionStatus,
    pub model: String,
    pub settings: Value,
    pub message_count: i64,
    pub idea_count: i64,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize)]
pub struct SessionListResponse {
    pub sessions: Vec<SessionPublic>,
    pub total: usize,
}

#[derive(Debug, Clone, Serialize)]
pub struct MessagePublic {
    pub id: Uuid,
    pub session_id: Uuid,
    pub role: MessageRole,
    pub content: String,
    pub metadata: Value,
    pub order_index: i64,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize)]
pub struct SessionMessagesResponse {
    pub session_id: Uuid,
    pub title: String,
    pub framework: FrameworkType,
    pub template_id: Option<Uuid>,
    pub template_name: Option<String>,
    pub template_steps: Option<Vec<TemplateStepSchema>>,
    pub settings: Value,
    pub model: String,
    pub messages: Vec<MessagePublic>,
}

#[derive(Debug, Clone, Serialize)]
pub struct IdeaPublic {
    pub id: Uuid,
    pub session_id: Uuid,
    pub message_id: Option<Uuid>,
    pub title: String,
    pub description: Option<String>,
    pub category: Option<String>,
    pub tags: Vec<String>,
    pub priority: Option<i64>,
    pub status: IdeaStatus,
    pub parent_idea_id: Option<Uuid>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize)]
pub struct IdeaListResponse {
    pub ideas: Vec<IdeaPublic>,
    pub total: usize,
}

#[derive(Debug, Clone, Serialize)]
pub struct IdeaExtractResponse {
    pub extracted: Vec<IdeaPublic>,
    pub created_count: usize,
    pub skipped_duplicates: usize,
    pub method: String,
    pub model: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct ChatRefineResponse {
    pub action: String,
    pub session_id: Uuid,
    pub model: String,
    pub fallback_used: bool,
    pub analysis: String,
    pub message_id: Uuid,
    pub refined_idea: Option<IdeaPublic>,
    pub parent_idea_ids: Vec<Uuid>,
}

#[derive(Debug, Clone, Serialize)]
pub struct FreeModelInfo {
    pub id: String,
    pub name: String,
    pub tier: String,
    pub context_length: Option<i64>,
    pub summary: String,
    pub is_free_verified: bool,
}

#[derive(Debug, Clone, Serialize)]
pub struct ModelsListResponse {
    pub default_model: String,
    pub free_only_enforced: bool,
    pub models: Vec<FreeModelInfo>,
}

#[derive(Debug, Clone, Serialize)]
pub struct OpenRouterStatusResponse {
    pub configured: bool,
    pub reachable: bool,
    pub free_only_enforced: bool,
    pub free_model_count: usize,
    pub default_model: String,
    pub detail: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct MindMapNodeData {
    pub kind: String,
    pub label: String,
    pub description: Option<String>,
    pub category: Option<String>,
    pub status: Option<IdeaStatus>,
    pub priority: Option<i64>,
    pub tags: Vec<String>,
    pub idea_id: Option<Uuid>,
    pub parent_idea_id: Option<Uuid>,
    pub child_count: usize,
    pub idea_count: usize,
}

#[derive(Debug, Clone, Serialize)]
pub struct MindMapNode {
    pub id: String,
    #[serde(rename = "type")]
    pub node_type: String,
    pub position: serde_json::Map<String, Value>,
    pub data: MindMapNodeData,
}

#[derive(Debug, Clone, Serialize)]
pub struct MindMapEdge {
    pub id: String,
    pub source: String,
    pub target: String,
    pub kind: String,
    pub animated: bool,
}

#[derive(Debug, Clone, Serialize)]
pub struct MindMapBranch {
    pub id: String,
    pub label: String,
    pub ideas: Vec<IdeaPublic>,
}

#[derive(Debug, Clone, Serialize)]
pub struct MindMapResponse {
    pub session_id: Uuid,
    pub topic: String,
    pub framework: FrameworkType,
    pub total_ideas: usize,
    pub method: String,
    pub model: Option<String>,
    pub branches: Vec<MindMapBranch>,
    pub nodes: Vec<MindMapNode>,
    pub edges: Vec<MindMapEdge>,
}

/// Parse RFC3339 or SQLite CURRENT_TIMESTAMP timestamps consistently.
pub fn parse_db_timestamp(raw: &str) -> DateTime<Utc> {
    if let Ok(dt) = DateTime::parse_from_rfc3339(raw) {
        return dt.with_timezone(&Utc);
    }
    if let Ok(naive) = NaiveDateTime::parse_from_str(raw, "%Y-%m-%d %H:%M:%S%.f") {
        return DateTime::from_naive_utc_and_offset(naive, Utc);
    }
    if let Ok(naive) = NaiveDateTime::parse_from_str(raw, "%Y-%m-%d %H:%M:%S") {
        return DateTime::from_naive_utc_and_offset(naive, Utc);
    }
    Utc::now()
}

pub fn now_iso() -> String {
    Utc::now().format("%Y-%m-%d %H:%M:%S%.6f").to_string()
}
