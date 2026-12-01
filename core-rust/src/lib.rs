pub mod ai;
pub mod auth;
pub mod config;
pub mod db;
pub mod error;
pub mod models;
pub mod prompts;
pub mod routes;

use axum::{
    http::{header, HeaderName, HeaderValue, Method},
    routing::{delete, get, patch, post},
    Router,
};
use reqwest::Client;
use sqlx::SqlitePool;
use std::sync::Arc;
use tower_http::cors::CorsLayer;

pub use config::AppConfig;
pub use db::init_pool_and_seed;

#[derive(Clone)]
pub struct AppState {
    pub config: Arc<AppConfig>,
    pub pool: SqlitePool,
    pub http: Client,
}

impl AppState {
    pub fn new(config: AppConfig, pool: SqlitePool) -> Self {
        let http = Client::builder()
            .timeout(std::time::Duration::from_secs(90))
            .build()
            .expect("reqwest HTTP client");
        Self {
            config: Arc::new(config),
            pool,
            http,
        }
    }
}

pub fn build_router(state: AppState) -> Router {
    let mut allowed_origins: Vec<HeaderValue> = state
        .config
        .cors_origins
        .iter()
        .filter_map(|origin| origin.parse::<HeaderValue>().ok())
        .collect();

    for tauri_origin in [
        "http://tauri.localhost",
        "https://tauri.localhost",
        "tauri://localhost",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ] {
        if let Ok(val) = tauri_origin.parse::<HeaderValue>() {
            if !allowed_origins.contains(&val) {
                allowed_origins.push(val);
            }
        }
    }

    let cors = CorsLayer::new()
        .allow_origin(allowed_origins)
        .allow_methods([
            Method::GET,
            Method::POST,
            Method::PATCH,
            Method::PUT,
            Method::DELETE,
            Method::OPTIONS,
        ])
        .allow_headers([
            header::CONTENT_TYPE,
            header::AUTHORIZATION,
            header::ACCEPT,
            HeaderName::from_static("x-openrouter-api-key"),
        ])
        .allow_credentials(true);

    Router::new()
        .route("/health", get(routes::health::health_check))
        .route("/api/health", get(routes::health::health_check))
        .route("/api/auth/register", post(auth::register))
        .route("/api/auth/login", post(auth::login))
        .route("/api/auth/logout", post(auth::logout))
        .route("/api/auth/me", get(auth::me).patch(auth::update_me))
        .route("/api/models", get(routes::models::list_models))
        .route("/api/models/status", get(routes::models::openrouter_status))
        .route(
            "/api/settings/openrouter-key",
            get(routes::models::get_openrouter_key_status).put(routes::models::update_openrouter_key),
        )
        .route(
            "/api/templates",
            get(routes::templates::list_templates).post(routes::templates::create_template),
        )
        .route(
            "/api/templates/{template_id}",
            delete(routes::templates::delete_template),
        )
        .route(
            "/api/sessions",
            get(routes::sessions::list_sessions).post(routes::sessions::create_session),
        )
        .route(
            "/api/sessions/{session_id}",
            get(routes::sessions::get_session)
                .patch(routes::sessions::update_session)
                .delete(routes::sessions::delete_session),
        )
        .route(
            "/api/sessions/{session_id}/messages",
            get(routes::chat::get_session_messages),
        )
        .route("/api/chat/stream", post(routes::chat::stream_chat))
        .route("/api/chat/refine", post(routes::chat::refine_ideas))
        .route(
            "/api/sessions/{session_id}/ideas",
            get(routes::ideas::list_ideas).post(routes::ideas::create_idea),
        )
        .route(
            "/api/sessions/{session_id}/ideas/extract",
            post(routes::ideas::extract_ideas),
        )
        .route(
            "/api/ideas/{idea_id}",
            patch(routes::ideas::update_idea).delete(routes::ideas::delete_idea),
        )
        .route(
            "/api/sessions/{session_id}/mindmap",
            get(routes::ideas::get_mindmap),
        )
        .route(
            "/api/sessions/{session_id}/mindmap/ai",
            post(routes::ideas::organize_mindmap_ai),
        )
        .route(
            "/api/export/{session_id}/markdown",
            get(routes::export::export_markdown),
        )
        .route(
            "/api/export/{session_id}/json",
            get(routes::export::export_json),
        )
        .route(
            "/api/export/{session_id}/pdf",
            get(routes::export::export_pdf),
        )
        .layer(cors)
        .with_state(state)
}
