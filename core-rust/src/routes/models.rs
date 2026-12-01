use axum::{extract::State, http::HeaderMap, Json};
use serde::{Deserialize, Serialize};

use crate::{
    ai::{fallback_free_catalog, fetch_live_free_models},
    auth::{
        resolve_effective_openrouter_key, save_user_openrouter_key, AuthUser, OptionalAuthUser,
    },
    error::AppError,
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

fn mask_key(key: &str) -> Option<String> {
    if key.len() > 10 {
        Some(format!("{}••••{}", &key[..6], &key[key.len() - 4..]))
    } else if !key.is_empty() {
        Some("••••••••".to_string())
    } else {
        None
    }
}

pub async fn get_openrouter_key_status(
    OptionalAuthUser(maybe_user): OptionalAuthUser,
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Json<OpenRouterKeyStatus> {
    let key = resolve_effective_openrouter_key(&state, &headers, maybe_user.map(|u| u.id))
        .await
        .unwrap_or_default();
    Json(OpenRouterKeyStatus {
        configured: !key.is_empty(),
        masked_key: mask_key(&key),
    })
}

pub async fn update_openrouter_key(
    AuthUser(user): AuthUser,
    State(state): State<AppState>,
    Json(payload): Json<UpdateOpenRouterKeyRequest>,
) -> Result<Json<OpenRouterKeyStatus>, AppError> {
    let cleaned = payload.api_key.trim().to_string();
    save_user_openrouter_key(&state, user.id, &cleaned).await?;

    // On Desktop (OS Keychain / AppData), also persist locally for the desktop shell.
    if state.config.key_persister.is_some() || state.config.key_file_path.is_some() {
        state.config.set_openrouter_key(cleaned.clone());
    }

    Ok(Json(OpenRouterKeyStatus {
        configured: !cleaned.is_empty(),
        masked_key: mask_key(&cleaned),
    }))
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
    OptionalAuthUser(maybe_user): OptionalAuthUser,
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Json<OpenRouterStatusResponse> {
    let configured =
        resolve_effective_openrouter_key(&state, &headers, maybe_user.map(|u| u.id))
            .await
            .is_some();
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
