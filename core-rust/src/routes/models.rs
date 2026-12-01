use axum::{extract::State, http::HeaderMap, Json};
use serde::{Deserialize, Serialize};

use crate::{
    ai::{fallback_free_catalog, fetch_live_free_models},
    models::{ModelsListResponse, OpenRouterStatusResponse},
    AppState,
};

pub fn extract_request_openrouter_key(headers: &HeaderMap) -> Option<String> {
    headers
        .get("x-openrouter-api-key")
        .and_then(|v| v.to_str().ok())
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
}

#[derive(Debug, Deserialize)]
pub struct UpdateOpenRouterKeyRequest {
    pub api_key: String,
}

#[derive(Debug, Serialize)]
pub struct OpenRouterKeyStatus {
    pub configured: bool,
    pub masked_key: Option<String>,
}

pub async fn get_openrouter_key_status(State(state): State<AppState>) -> Json<OpenRouterKeyStatus> {
    let key = state.config.openrouter_key();
    let masked = if key.len() > 10 {
        Some(format!("{}••••{}", &key[..6], &key[key.len() - 4..]))
    } else if !key.is_empty() {
        Some("••••••••".to_string())
    } else {
        None
    };
    Json(OpenRouterKeyStatus {
        configured: !key.is_empty(),
        masked_key: masked,
    })
}

pub async fn update_openrouter_key(
    State(state): State<AppState>,
    Json(payload): Json<UpdateOpenRouterKeyRequest>,
) -> Json<OpenRouterKeyStatus> {
    state.config.set_openrouter_key(payload.api_key);
    get_openrouter_key_status(State(state)).await
}

pub async fn list_models(State(state): State<AppState>) -> Json<ModelsListResponse> {
    let models = fetch_live_free_models(&state.http, &state.config)
        .await
        .unwrap_or_else(|_| fallback_free_catalog());

    Json(ModelsListResponse {
        default_model: state.config.default_model.clone(),
        free_only_enforced: true,
        models,
    })
}

pub async fn openrouter_status(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Json<OpenRouterStatusResponse> {
    let configured = extract_request_openrouter_key(&headers).is_some()
        || !state.config.openrouter_key().is_empty();
    match fetch_live_free_models(&state.http, &state.config).await {
        Ok(models) => Json(OpenRouterStatusResponse {
            configured,
            reachable: true,
            free_only_enforced: true,
            free_model_count: models.len(),
            default_model: state.config.default_model.clone(),
            detail: if configured {
                format!(
                    "OpenRouter API key configured; {} verified free models ready.",
                    models.len()
                )
            } else {
                "OpenRouter catalog reachable, but OPENROUTER_API_KEY is missing.".into()
            },
        }),
        Err(err) => Json(OpenRouterStatusResponse {
            configured,
            reachable: false,
            free_only_enforced: true,
            free_model_count: fallback_free_catalog().len(),
            default_model: state.config.default_model.clone(),
            detail: format!("Live OpenRouter check failed ({err}); curated free catalog ready."),
        }),
    }
}
