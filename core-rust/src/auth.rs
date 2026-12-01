use aes_gcm::{
    aead::{Aead, KeyInit},
    Aes256Gcm, Nonce,
};
use axum::{
    extract::{FromRequestParts, State},
    http::{header, request::Parts, HeaderMap, HeaderValue, StatusCode},
    response::IntoResponse,
    Json,
};
use base64::Engine;
use chrono::{Duration, Utc};
use jsonwebtoken::{decode, encode, Algorithm, DecodingKey, EncodingKey, Header, Validation};
use regex::Regex;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use sha2::{Digest, Sha256};
use std::sync::OnceLock;
use uuid::Uuid;

use crate::{
    db::{db_uuid, parse_uuid},
    error::AppError,
    models::{now_iso, parse_db_timestamp, AuthResponse, MessageResponse, UserPublic},
    AppState,
};

const MAX_AVATAR_LEN: usize = 450_000;

fn email_regex() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| Regex::new(r"^[^@\s]+@[^@\s]+\.[^@\s]+$").unwrap())
}

fn avatar_prefix_regex() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| {
        Regex::new(r"(?i)^data:image/(?:png|jpeg|jpg|webp|gif);base64,").unwrap()
    })
}

#[derive(Debug, Serialize, Deserialize)]
struct Claims {
    sub: String,
    #[serde(rename = "type")]
    token_type: String,
    iat: i64,
    exp: i64,
}

#[derive(Debug, Deserialize)]
pub struct RegisterRequest {
    pub name: String,
    pub email: String,
    pub password: String,
}

#[derive(Debug, Deserialize)]
pub struct LoginRequest {
    pub email: String,
    pub password: String,
}

#[derive(Debug, Deserialize)]
pub struct UpdateProfileRequest {
    #[serde(default)]
    pub name: Option<String>,
    #[serde(default, deserialize_with = "deserialize_double_option")]
    pub avatar_url: Option<Option<String>>,
}

fn deserialize_double_option<'de, D>(deserializer: D) -> Result<Option<Option<String>>, D::Error>
where
    D: serde::Deserializer<'de>,
{
    Deserialize::deserialize(deserializer).map(Some)
}

pub fn create_access_token(user_id: Uuid, state: &AppState) -> Result<String, AppError> {
    let now = Utc::now();
    let exp = now + Duration::minutes(state.config.access_token_expire_minutes);
    let claims = Claims {
        sub: user_id.to_string(),
        token_type: "access".to_string(),
        iat: now.timestamp(),
        exp: exp.timestamp(),
    };
    encode(
        &Header::new(Algorithm::HS256),
        &claims,
        &EncodingKey::from_secret(state.config.secret_key.as_bytes()),
    )
    .map_err(|e| AppError::Internal(format!("JWT encode failed: {e}")))
}

pub fn decode_access_token(token: &str, state: &AppState) -> Result<Uuid, AppError> {
    let mut validation = Validation::new(Algorithm::HS256);
    validation.set_required_spec_claims(&["sub", "exp"]);
    let data = decode::<Claims>(
        token,
        &DecodingKey::from_secret(state.config.secret_key.as_bytes()),
        &validation,
    )
    .map_err(|_| AppError::Unauthorized("Invalid or expired authentication token".into()))?;

    if data.claims.token_type != "access" {
        return Err(AppError::Unauthorized("Invalid token type".into()));
    }
    parse_uuid(&data.claims.sub)
        .map_err(|_| AppError::Unauthorized("Malformed token subject".into()))
}

pub struct AuthUser(pub UserPublic);

impl FromRequestParts<AppState> for AuthUser {
    type Rejection = AppError;

    async fn from_request_parts(
        parts: &mut Parts,
        state: &AppState,
    ) -> Result<Self, Self::Rejection> {
        let token = extract_token(&parts.headers, &state.config.auth_cookie_name)
            .ok_or_else(|| AppError::Unauthorized("Authentication required".into()))?;
        let user_id = decode_access_token(&token, state)?;
        let user = load_user_by_id(state, user_id)
            .await?
            .ok_or_else(|| AppError::Unauthorized("User account not found".into()))?;
        Ok(Self(user))
    }
}

pub struct OptionalAuthUser(pub Option<UserPublic>);

impl FromRequestParts<AppState> for OptionalAuthUser {
    type Rejection = AppError;

    async fn from_request_parts(
        parts: &mut Parts,
        state: &AppState,
    ) -> Result<Self, Self::Rejection> {
        let Some(token) = extract_token(&parts.headers, &state.config.auth_cookie_name) else {
            return Ok(Self(None));
        };
        let Ok(user_id) = decode_access_token(&token, state) else {
            return Ok(Self(None));
        };
        let user = load_user_by_id(state, user_id).await.ok().flatten();
        Ok(Self(user))
    }
}

fn derive_aes_key(secret: &str) -> [u8; 32] {
    let mut hasher = Sha256::new();
    hasher.update(b"spur.openrouter.key.v1:");
    hasher.update(secret.as_bytes());
    hasher.finalize().into()
}

pub fn encrypt_user_secret(secret: &str, plaintext: &str) -> Result<String, AppError> {
    let key = derive_aes_key(secret);
    let cipher = Aes256Gcm::new_from_slice(&key)
        .map_err(|e| AppError::Internal(format!("Cipher init failed: {e}")))?;
    let nonce_uuid = Uuid::new_v4();
    let nonce_bytes = &nonce_uuid.as_bytes()[..12];
    let nonce = Nonce::from_slice(nonce_bytes);
    let encrypted = cipher
        .encrypt(nonce, plaintext.as_bytes())
        .map_err(|e| AppError::Internal(format!("Secret encryption failed: {e}")))?;
    let mut payload = Vec::with_capacity(12 + encrypted.len());
    payload.extend_from_slice(nonce_bytes);
    payload.extend_from_slice(&encrypted);
    Ok(format!(
        "v1:{}",
        base64::engine::general_purpose::STANDARD.encode(payload)
    ))
}

pub fn decrypt_user_secret(secret: &str, encoded: &str) -> Option<String> {
    let b64 = encoded.strip_prefix("v1:")?;
    let raw = base64::engine::general_purpose::STANDARD.decode(b64).ok()?;
    if raw.len() <= 12 {
        return None;
    }
    let (nonce_bytes, ciphertext) = raw.split_at(12);
    let key = derive_aes_key(secret);
    let cipher = Aes256Gcm::new_from_slice(&key).ok()?;
    let plaintext = cipher
        .decrypt(Nonce::from_slice(nonce_bytes), ciphertext)
        .ok()?;
    String::from_utf8(plaintext).ok()
}

pub async fn load_user_openrouter_key(state: &AppState, user_id: Uuid) -> Option<String> {
    let row: Option<(Option<String>,)> = sqlx::query_as(
        "SELECT openrouter_api_key_enc FROM users WHERE id = ? LIMIT 1",
    )
    .bind(db_uuid(user_id))
    .fetch_optional(&state.pool)
    .await
    .ok()?;
    let enc = row?.0?;
    decrypt_user_secret(&state.config.secret_key, &enc)
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
}

pub async fn save_user_openrouter_key(
    state: &AppState,
    user_id: Uuid,
    api_key: &str,
) -> Result<(), AppError> {
    let cleaned = api_key.trim();
    let stored = if cleaned.is_empty() {
        None
    } else {
        Some(encrypt_user_secret(&state.config.secret_key, cleaned)?)
    };
    sqlx::query("UPDATE users SET openrouter_api_key_enc = ?, updated_at = ? WHERE id = ?")
        .bind(stored)
        .bind(now_iso())
        .bind(db_uuid(user_id))
        .execute(&state.pool)
        .await?;
    Ok(())
}

pub async fn resolve_effective_openrouter_key(
    state: &AppState,
    headers: &HeaderMap,
    user_id: Option<Uuid>,
) -> Option<String> {
    if let Some(hdr) = headers
        .get("x-openrouter-api-key")
        .and_then(|v| v.to_str().ok())
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
    {
        return Some(hdr);
    }
    if let Some(uid) = user_id {
        if let Some(user_key) = load_user_openrouter_key(state, uid).await {
            return Some(user_key);
        }
    }
    let server_key = state.config.openrouter_key();
    if server_key.is_empty() {
        None
    } else {
        Some(server_key)
    }
}

fn extract_token(headers: &HeaderMap, cookie_name: &str) -> Option<String> {
    if let Some(auth) = headers.get(header::AUTHORIZATION).and_then(|v| v.to_str().ok()) {
        if let Some(bearer) = auth.strip_prefix("Bearer ").or_else(|| auth.strip_prefix("bearer ")) {
            let trimmed = bearer.trim();
            if !trimmed.is_empty() {
                return Some(trimmed.to_string());
            }
        }
    }
    if let Some(cookie_hdr) = headers.get(header::COOKIE).and_then(|v| v.to_str().ok()) {
        for part in cookie_hdr.split(';') {
            if let Some((k, v)) = part.trim().split_once('=') {
                if k.trim() == cookie_name && !v.trim().is_empty() {
                    return Some(v.trim().to_string());
                }
            }
        }
    }
    None
}

type UserRow = (
    String,
    String,
    String,
    Option<String>,
    String,
    String,
    String,
);

fn row_to_user(row: UserRow) -> Result<UserPublic, AppError> {
    let (id, name, email, avatar_url, settings_str, created_at, updated_at) = row;
    let settings: Value = serde_json::from_str(&settings_str).unwrap_or_else(|_| Value::Object(Default::default()));
    Ok(UserPublic {
        id: parse_uuid(&id)?,
        name,
        email,
        avatar_url,
        settings,
        created_at: parse_db_timestamp(&created_at),
        updated_at: parse_db_timestamp(&updated_at),
    })
}

pub async fn load_user_by_id(state: &AppState, user_id: Uuid) -> Result<Option<UserPublic>, AppError> {
    let row: Option<UserRow> = sqlx::query_as(
        "SELECT id, name, email, avatar_url, settings, created_at, updated_at \
         FROM users WHERE id = ? LIMIT 1",
    )
    .bind(db_uuid(user_id))
    .fetch_optional(&state.pool)
    .await?;

    row.map(row_to_user).transpose()
}

fn set_auth_cookie_header(state: &AppState, token: &str) -> HeaderValue {
    let max_age = state.config.access_token_expire_minutes * 60;
    let secure = if state.config.cookie_secure { "; Secure" } else { "" };
    let val = format!(
        "{}={}; Path=/; HttpOnly; Max-Age={}; SameSite={}{}",
        state.config.auth_cookie_name,
        token,
        max_age,
        state.config.auth_cookie_samesite,
        secure
    );
    HeaderValue::from_str(&val).unwrap_or_else(|_| HeaderValue::from_static(""))
}

fn clear_auth_cookie_header(state: &AppState) -> HeaderValue {
    let val = format!(
        "{}=; Path=/; HttpOnly; Max-Age=0; SameSite={}",
        state.config.auth_cookie_name, state.config.auth_cookie_samesite
    );
    HeaderValue::from_str(&val).unwrap_or_else(|_| HeaderValue::from_static(""))
}

fn validate_email(raw: &str) -> Result<String, AppError> {
    let cleaned = raw.trim().to_lowercase();
    if cleaned.is_empty() || cleaned.len() > 320 || !email_regex().is_match(&cleaned) {
        return Err(AppError::Unprocessable("Invalid email address".into()));
    }
    Ok(cleaned)
}

fn validate_password(raw: &str) -> Result<(), AppError> {
    if raw.len() < 8 {
        return Err(AppError::Unprocessable(
            "Password must be at least 8 characters long".into(),
        ));
    }
    if raw.len() > 72 {
        return Err(AppError::Unprocessable(
            "Password must not exceed 72 bytes".into(),
        ));
    }
    Ok(())
}

pub fn validate_avatar_data_url(raw: &str) -> Result<String, AppError> {
    let cleaned = raw.trim();
    if cleaned.len() > MAX_AVATAR_LEN {
        return Err(AppError::Unprocessable(
            "Profile picture image is too large (max ~320 KB)".into(),
        ));
    }
    let Some(m) = avatar_prefix_regex().find(cleaned) else {
        return Err(AppError::Unprocessable(
            "Profile picture must be a PNG, JPEG, WebP, or GIF image".into(),
        ));
    };
    let encoded = &cleaned[m.end()..];
    if encoded.is_empty()
        || base64::engine::general_purpose::STANDARD
            .decode(encoded)
            .is_err()
    {
        return Err(AppError::Unprocessable(
            "Profile picture contains invalid image encoding".into(),
        ));
    }
    Ok(cleaned.to_string())
}

fn client_rate_key(headers: &HeaderMap, action: &str, email: &str) -> String {
    let ip = headers
        .get("x-forwarded-for")
        .or_else(|| headers.get("x-real-ip"))
        .and_then(|v| v.to_str().ok())
        .and_then(|raw| raw.split(',').next())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or("local");
    format!("{action}:{ip}:{}", email.trim().to_lowercase())
}

pub async fn register(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<RegisterRequest>,
) -> Result<impl IntoResponse, AppError> {
    let rate_key = client_rate_key(&headers, "register", &payload.email);
    state.auth_rate_limiter.check_and_record(&rate_key, 15, 60)?;

    let name = payload.name.trim().to_string();
    if name.is_empty() || name.len() > 255 {
        return Err(AppError::Unprocessable("Name cannot be empty".into()));
    }
    let email = validate_email(&payload.email)?;
    validate_password(&payload.password)?;

    let exists: Option<(String,)> =
        sqlx::query_as("SELECT id FROM users WHERE email = ? LIMIT 1")
            .bind(&email)
            .fetch_optional(&state.pool)
            .await?;
    if exists.is_some() {
        return Err(AppError::Conflict(
            "An account with this email already exists".into(),
        ));
    }

    let hash = bcrypt::hash(payload.password, bcrypt::DEFAULT_COST)
        .map_err(|e| AppError::Internal(format!("Password hash error: {e}")))?;
    let user_id = Uuid::new_v4();
    let ts = now_iso();

    sqlx::query(
        "INSERT INTO users (id, name, email, password_hash, avatar_url, settings, created_at, updated_at) \
         VALUES (?, ?, ?, ?, NULL, '{}', ?, ?)",
    )
    .bind(db_uuid(user_id))
    .bind(&name)
    .bind(&email)
    .bind(&hash)
    .bind(&ts)
    .bind(&ts)
    .execute(&state.pool)
    .await?;

    let user = load_user_by_id(&state, user_id)
        .await?
        .ok_or_else(|| AppError::Internal("Created user not found".into()))?;
    let token = create_access_token(user_id, &state)?;
    let mut headers = HeaderMap::new();
    headers.insert(header::SET_COOKIE, set_auth_cookie_header(&state, &token));

    Ok((
        StatusCode::CREATED,
        headers,
        Json(AuthResponse {
            user,
            access_token: token,
        }),
    ))
}

pub async fn login(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<LoginRequest>,
) -> Result<impl IntoResponse, AppError> {
    let rate_key = client_rate_key(&headers, "login", &payload.email);
    state.auth_rate_limiter.check_and_record(&rate_key, 15, 60)?;

    let email = validate_email(&payload.email)?;
    let row: Option<(String, String)> =
        sqlx::query_as("SELECT id, password_hash FROM users WHERE email = ? LIMIT 1")
            .bind(&email)
            .fetch_optional(&state.pool)
            .await?;

    let Some((id_str, password_hash)) = row else {
        return Err(AppError::Unauthorized("Invalid email or password".into()));
    };

    let ok = bcrypt::verify(&payload.password, &password_hash).unwrap_or(false);
    if !ok {
        return Err(AppError::Unauthorized("Invalid email or password".into()));
    }

    let user_id = parse_uuid(&id_str)?;
    let user = load_user_by_id(&state, user_id)
        .await?
        .ok_or_else(|| AppError::Unauthorized("Invalid email or password".into()))?;
    let token = create_access_token(user_id, &state)?;
    let mut headers = HeaderMap::new();
    headers.insert(header::SET_COOKIE, set_auth_cookie_header(&state, &token));

    Ok((
        StatusCode::OK,
        headers,
        Json(AuthResponse {
            user,
            access_token: token,
        }),
    ))
}

pub async fn logout(State(state): State<AppState>) -> impl IntoResponse {
    let mut headers = HeaderMap::new();
    headers.insert(header::SET_COOKIE, clear_auth_cookie_header(&state));
    (
        StatusCode::OK,
        headers,
        Json(MessageResponse {
            detail: "Logged out successfully".into(),
        }),
    )
}

pub async fn me(AuthUser(user): AuthUser) -> Json<UserPublic> {
    Json(user)
}

pub async fn update_me(
    AuthUser(user): AuthUser,
    State(state): State<AppState>,
    Json(payload): Json<UpdateProfileRequest>,
) -> Result<Json<UserPublic>, AppError> {
    let next_name = match payload.name {
        Some(raw) => {
            let trimmed = raw.trim().to_string();
            if trimmed.is_empty() || trimmed.len() > 255 {
                return Err(AppError::Unprocessable("Name cannot be empty".into()));
            }
            trimmed
        }
        None => user.name.clone(),
    };

    let next_avatar = match payload.avatar_url {
        Some(Some(raw)) => Some(validate_avatar_data_url(&raw)?),
        Some(None) => None,
        None => user.avatar_url.clone(),
    };

    let ts = now_iso();
    sqlx::query("UPDATE users SET name = ?, avatar_url = ?, updated_at = ? WHERE id = ?")
        .bind(&next_name)
        .bind(&next_avatar)
        .bind(&ts)
        .bind(db_uuid(user.id))
        .execute(&state.pool)
        .await?;

    let updated = load_user_by_id(&state, user.id)
        .await?
        .ok_or_else(|| AppError::NotFound("User not found".into()))?;
    Ok(Json(updated))
}
