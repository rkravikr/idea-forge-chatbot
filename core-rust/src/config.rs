use std::sync::RwLock;

/// Runtime configuration shared by both hosted Web and embedded Desktop Axum servers.
#[derive(Debug)]
pub struct AppConfig {
    pub app_name: String,
    pub environment: String,
    pub secret_key: String,
    pub database_url: String,
    pub openrouter_api_key: RwLock<String>,
    pub openrouter_base_url: String,
    pub default_model: String,
    pub auth_cookie_name: String,
    pub auth_cookie_samesite: String,
    pub cookie_secure: bool,
    pub access_token_expire_minutes: i64,
    pub cors_origins: Vec<String>,
    pub key_file_path: Option<std::path::PathBuf>,
}

impl AppConfig {
    pub fn from_env() -> Self {
        let app_name = env_or("APP_NAME", "Spur");
        let environment = env_or("APP_ENV", "development");
        let secret_key = env_or("SECRET_KEY", "dev-insecure-change-me-at-least-32-bytes");
        let database_url = normalize_sqlite_url(&env_or("DATABASE_URL", "sqlite://./backend/app.db"));
        let openrouter_api_key = RwLock::new(std::env::var("OPENROUTER_API_KEY").unwrap_or_default());
        let openrouter_base_url = env_or("OPENROUTER_BASE_URL", "https://openrouter.ai/api/v1")
            .trim_end_matches('/')
            .to_string();
        let default_model = env_or("DEFAULT_MODEL", "auto");
        let auth_cookie_name = env_or("AUTH_COOKIE_NAME", "spur_session");
        let auth_cookie_samesite = env_or("AUTH_COOKIE_SAMESITE", "lax").to_lowercase();
        let cookie_secure = environment.eq_ignore_ascii_case("production");
        let access_token_expire_minutes = std::env::var("ACCESS_TOKEN_EXPIRE_MINUTES")
            .ok()
            .and_then(|v| v.parse::<i64>().ok())
            .unwrap_or(60 * 24 * 7);

        let cors_origins = parse_cors_origins(
            &std::env::var("CORS_ORIGINS").unwrap_or_else(|_| "http://localhost:3000".to_string()),
        );

        Self {
            app_name,
            environment,
            secret_key,
            database_url,
            openrouter_api_key,
            openrouter_base_url,
            default_model,
            auth_cookie_name,
            auth_cookie_samesite,
            cookie_secure,
            access_token_expire_minutes,
            cors_origins,
            key_file_path: None,
        }
    }

    pub fn openrouter_key(&self) -> String {
        self.openrouter_api_key
            .read()
            .map(|g| g.trim().to_string())
            .unwrap_or_default()
    }

    pub fn set_openrouter_key(&self, key: String) {
        let cleaned = key.trim().to_string();
        if let Ok(mut guard) = self.openrouter_api_key.write() {
            *guard = cleaned.clone();
        }
        if let Some(ref path) = self.key_file_path {
            if let Some(parent) = path.parent() {
                let _ = std::fs::create_dir_all(parent);
            }
            if cleaned.is_empty() {
                let _ = std::fs::remove_file(path);
            } else {
                let _ = std::fs::write(path, cleaned);
            }
        }
    }
}

fn env_or(name: &str, default: &str) -> String {
    std::env::var(name)
        .ok()
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| default.to_string())
}

fn normalize_sqlite_url(raw: &str) -> String {
    if let Some(rest) = raw.strip_prefix("sqlite:///") {
        return format!("sqlite://{rest}?mode=rwc");
    }
    if raw.starts_with("sqlite://") && !raw.contains("mode=") && !raw.contains(":memory:") {
        return format!("{raw}?mode=rwc");
    }
    raw.to_string()
}

fn parse_cors_origins(raw: &str) -> Vec<String> {
    let trimmed = raw.trim();
    if trimmed.starts_with('[') {
        if let Ok(parsed) = serde_json::from_str::<Vec<String>>(trimmed) {
            return parsed;
        }
    }
    trimmed
        .split(',')
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .collect()
}
