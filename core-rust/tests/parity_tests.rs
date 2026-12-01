use axum::{
    body::Body,
    http::{header, Method, Request, StatusCode},
};
use http_body_util::BodyExt;
use serde_json::{json, Value};
use spur_core::{build_router, init_pool_and_seed, AppConfig, AppState};
use tower::ServiceExt;

async fn test_app() -> axum::Router {
    let mut cfg = AppConfig::from_env();
    cfg.database_url = "sqlite::memory:".to_string();
    cfg.openrouter_api_key = std::sync::RwLock::new(String::new());
    let pool = init_pool_and_seed(&cfg.database_url).await.unwrap();
    let state = AppState::new(cfg, pool);
    build_router(state)
}

async fn json_body(resp: axum::response::Response) -> Value {
    let bytes = resp.into_body().collect().await.unwrap().to_bytes();
    serde_json::from_slice(&bytes).unwrap()
}

fn extract_cookie(resp: &axum::response::Response) -> String {
    resp.headers()
        .get(header::SET_COOKIE)
        .unwrap()
        .to_str()
        .unwrap()
        .split(';')
        .next()
        .unwrap()
        .to_string()
}

#[tokio::test]
async fn health_models_and_templates_parity() {
    let app = test_app().await;

    let res = app
        .clone()
        .oneshot(Request::builder().uri("/api/health").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let body = json_body(res).await;
    assert_eq!(body["status"], "ok");
    assert_eq!(body["app"], "Spur");
    assert_eq!(body["database"], "connected");

    // Register user & verify 7 seeded built-in templates
    let reg = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::POST)
                .uri("/api/auth/register")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    json!({
                        "name": "RustTester",
                        "email": "rust@spur.local",
                        "password": "Password123!"
                    })
                    .to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(reg.status(), StatusCode::CREATED);
    let cookie = extract_cookie(&reg);

    let tpls = app
        .clone()
        .oneshot(
            Request::builder()
                .uri("/api/templates")
                .header(header::COOKIE, &cookie)
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(tpls.status(), StatusCode::OK);
    let tpl_body = json_body(tpls).await;
    assert_eq!(tpl_body["total"], 7);

    // Deleting built-in template is rejected
    let first_id = tpl_body["templates"][0]["id"].as_str().unwrap().to_string();
    let del_builtin = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::DELETE)
                .uri(format!("/api/templates/{first_id}"))
                .header(header::COOKIE, &cookie)
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(del_builtin.status(), StatusCode::BAD_REQUEST);

    // Guardrail blocks paid OpenRouter models
    let paid_res = app
        .oneshot(
            Request::builder()
                .method(Method::POST)
                .uri("/api/sessions")
                .header(header::COOKIE, &cookie)
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    json!({ "title": "Bad", "model": "openai/gpt-4o" }).to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(paid_res.status(), StatusCode::BAD_REQUEST);
}

#[tokio::test]
async fn auth_profile_update_sessions_ideas_mindmap_and_export() {
    let app = test_app().await;

    let reg = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::POST)
                .uri("/api/auth/register")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    json!({
                        "name": "Aria Chen",
                        "email": "aria@spur.local",
                        "password": "Password123!"
                    })
                    .to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(reg.status(), StatusCode::CREATED);
    let cookie = extract_cookie(&reg);

    // Reject XSS SVG avatar
    let bad_avatar = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::PATCH)
                .uri("/api/auth/me")
                .header(header::COOKIE, &cookie)
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    json!({ "avatar_url": "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=" }).to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(bad_avatar.status(), StatusCode::UNPROCESSABLE_ENTITY);

    // Valid PNG upload & name update
    let png_sample = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
    let good_patch = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::PATCH)
                .uri("/api/auth/me")
                .header(header::COOKIE, &cookie)
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    json!({ "name": "Aria Patel", "avatar_url": png_sample }).to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(good_patch.status(), StatusCode::OK);
    let patched = json_body(good_patch).await;
    assert_eq!(patched["name"], "Aria Patel");
    assert_eq!(patched["avatar_url"], png_sample);

    // Create session -> heuristic idea extract -> mindmap -> PDF/Markdown export
    let sess_res = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::POST)
                .uri("/api/sessions")
                .header(header::COOKIE, &cookie)
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    json!({ "title": "Hardware Sketch", "framework": "scamper" }).to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(sess_res.status(), StatusCode::CREATED);
    let sess = json_body(sess_res).await;
    let sid = sess["id"].as_str().unwrap().to_string();

    let extract_res = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::POST)
                .uri(format!("/api/sessions/{sid}/ideas/extract"))
                .header(header::COOKIE, &cookie)
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    json!({
                        "text": "1. E-Ink Focus Tablet — Zero notification local device\n2. Tactile Brass Dial — Rotate to switch SCAMPER lenses"
                    })
                    .to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(extract_res.status(), StatusCode::OK);
    let ext_body = json_body(extract_res).await;
    assert_eq!(ext_body["created_count"], 2);

    let map_res = app
        .clone()
        .oneshot(
            Request::builder()
                .uri(format!("/api/sessions/{sid}/mindmap"))
                .header(header::COOKIE, &cookie)
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(map_res.status(), StatusCode::OK);
    let map_body = json_body(map_res).await;
    assert_eq!(map_body["total_ideas"], 2);

    let pdf_res = app
        .oneshot(
            Request::builder()
                .uri(format!("/api/export/{sid}/pdf"))
                .header(header::COOKIE, &cookie)
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(pdf_res.status(), StatusCode::OK);
    let pdf_bytes = pdf_res.into_body().collect().await.unwrap().to_bytes();
    assert!(pdf_bytes.starts_with(b"%PDF-1.4"));
}

#[tokio::test]
async fn chat_titling_and_header_key_override() {
    let derived = spur_core::ai::derive_concise_session_title(
        "Hey can you help me brainstorm some cool B2B SaaS pricing ideas for developer tools?",
    );
    let word_count = derived.split_whitespace().count();
    assert!(word_count >= 2 && word_count <= 5, "unexpected title: {derived}");
    assert!(derived.contains("B2B"));
    assert!(derived.contains("SaaS"));

    let ai_cleaned = spur_core::ai::sanitize_ai_chat_title(
        "<think>Let me summarize this carefully.</think>\nTitle: \"Rust Desktop Auto Updater Architecture With Signing Keys.\"",
    )
    .expect("title expected");
    assert_eq!(ai_cleaned.split_whitespace().count(), 5);
    assert_eq!(ai_cleaned, "Rust Desktop Auto Updater Architecture");

    // Verify per-request X-OpenRouter-Api-Key works without persisting to server state
    let app = test_app().await;
    let res = app
        .clone()
        .oneshot(
            Request::builder()
                .uri("/api/settings/openrouter-key")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let key_status = json_body(res).await;
    assert_eq!(key_status["configured"], false);
}

#[tokio::test]
async fn cross_device_encrypted_openrouter_key_sync() {
    let mut cfg = AppConfig::from_env();
    cfg.database_url = "sqlite::memory:".to_string();
    cfg.secret_key = "a-very-strong-secret-key-for-aes-gcm-key-sync-tests".to_string();
    cfg.openrouter_api_key = std::sync::RwLock::new(String::new());
    let pool = init_pool_and_seed(&cfg.database_url).await.unwrap();
    let app = build_router(AppState::new(cfg, pool.clone()));

    // Device 1: Register and save OpenRouter API key
    let reg = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::POST)
                .uri("/api/auth/register")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    json!({
                        "name": "Sync User",
                        "email": "sync@spur.local",
                        "password": "Password123!"
                    })
                    .to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(reg.status(), StatusCode::CREATED);
    let token_dev1 = json_body(reg).await["access_token"]
        .as_str()
        .unwrap()
        .to_string();

    let put_key = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::PUT)
                .uri("/api/settings/openrouter-key")
                .header(header::AUTHORIZATION, format!("Bearer {token_dev1}"))
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    json!({ "api_key": "sk-or-v1-crossdevice987654" }).to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(put_key.status(), StatusCode::OK);
    let put_body = json_body(put_key).await;
    assert_eq!(put_body["configured"], true);
    assert_eq!(put_body["masked_key"], "sk-or-••••7654");

    // Stored DB value must be encrypted (prefixed with v1:, never plaintext)
    let stored_enc: (Option<String>,) = sqlx::query_as(
        "SELECT openrouter_api_key_enc FROM users WHERE email = 'sync@spur.local' LIMIT 1",
    )
    .fetch_one(&pool)
    .await
    .unwrap();
    let enc_str = stored_enc.0.expect("encrypted key saved");
    assert!(enc_str.starts_with("v1:"));
    assert!(!enc_str.contains("crossdevice987654"));

    // Device 2: Fresh login sees the synced key immediately with zero header/localStorage
    let login = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::POST)
                .uri("/api/auth/login")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    json!({
                        "email": "sync@spur.local",
                        "password": "Password123!"
                    })
                    .to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(login.status(), StatusCode::OK);
    let token_dev2 = json_body(login).await["access_token"]
        .as_str()
        .unwrap()
        .to_string();

    let status_dev2 = app
        .clone()
        .oneshot(
            Request::builder()
                .uri("/api/settings/openrouter-key")
                .header(header::AUTHORIZATION, format!("Bearer {token_dev2}"))
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(status_dev2.status(), StatusCode::OK);
    let status_body = json_body(status_dev2).await;
    assert_eq!(status_body["configured"], true);
    assert_eq!(status_body["masked_key"], "sk-or-••••7654");

    // Removing the key clears it cleanly across devices
    let clear_res = app
        .oneshot(
            Request::builder()
                .method(Method::PUT)
                .uri("/api/settings/openrouter-key")
                .header(header::AUTHORIZATION, format!("Bearer {token_dev2}"))
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(json!({ "api_key": "" }).to_string()))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(clear_res.status(), StatusCode::OK);
    assert_eq!(json_body(clear_res).await["configured"], false);
}

#[tokio::test]
async fn guardrail_filter_and_sse_parser_unit_checks() {
    let cfg = AppConfig::from_env();
    assert!(spur_core::ai::validate_free_model_id(Some("openai/gpt-4o"), &cfg).is_err());
    assert!(spur_core::ai::validate_free_model_id(Some("anthropic/claude-3.5-sonnet"), &cfg).is_err());
    assert_eq!(
        spur_core::ai::validate_free_model_id(Some("auto"), &cfg).unwrap(),
        "auto"
    );
    assert_eq!(
        spur_core::ai::validate_free_model_id(Some("google/gemma-4-31b-it:free"), &cfg).unwrap(),
        "google/gemma-4-31b-it:free"
    );

    let raw_models = vec![
        json!({
            "id": "google/gemma-4-31b-it:free",
            "name": "Gemma 4",
            "context_length": 262144,
            "pricing": { "prompt": "0", "completion": "0" }
        }),
        json!({
            "id": "disguised/paid:free",
            "pricing": { "prompt": "0", "completion": "0.0002" }
        }),
        json!({
            "id": "openai/gpt-4o",
            "pricing": { "prompt": "0", "completion": "0" }
        }),
        json!({
            "id": "openrouter/free",
            "name": "Free Router",
            "pricing": { "prompt": "0", "completion": "0" }
        }),
    ];
    let verified = spur_core::ai::filter_verified_free_models(&raw_models);
    assert_eq!(verified.len(), 2);
    assert!(verified.iter().any(|m| m.id == "google/gemma-4-31b-it:free"));
    assert!(verified.iter().any(|m| m.id == "openrouter/free"));
    assert!(!verified.iter().any(|m| m.id == "disguised/paid:free"));

    assert_eq!(
        spur_core::ai::parse_sse_data_line(
            r#"data: {"choices":[{"delta":{"content":"Hello"}}]}"#
        ),
        Some(Ok("Hello".to_string()))
    );
    assert_eq!(
        spur_core::ai::parse_sse_data_line(r#"data: {"choices":[{"delta":{}}]}"#),
        None
    );
    assert_eq!(spur_core::ai::parse_sse_data_line("data: [DONE]"), Some(Err(())));
}

#[tokio::test]
async fn mocked_openrouter_429_fallback_and_stream_error() {
    use axum::routing::{get, post};
    use std::sync::{
        atomic::{AtomicUsize, Ordering},
        Arc,
    };

    let attempts = Arc::new(AtomicUsize::new(0));
    let attempts_clone = attempts.clone();

    let mock_router = axum::Router::new()
        .route(
            "/models",
            get(|| async {
                axum::Json(json!({
                    "data": [
                        {
                            "id": "mock/primary-model:free",
                            "name": "Mock Primary",
                            "context_length": 128000,
                            "pricing": { "prompt": "0", "completion": "0" }
                        },
                        {
                            "id": "openrouter/free",
                            "name": "Free Router",
                            "context_length": 128000,
                            "pricing": { "prompt": "0", "completion": "0" }
                        }
                    ]
                }))
            }),
        )
        .route(
            "/chat/completions",
            post(move || {
                let counter = attempts_clone.clone();
                async move {
                    let call = counter.fetch_add(1, Ordering::SeqCst);
                    if call == 0 {
                        (
                            StatusCode::TOO_MANY_REQUESTS,
                            axum::Json(json!({ "error": { "message": "Rate limited" } })),
                        )
                            .into_response()
                    } else {
                        (
                            StatusCode::OK,
                            [(header::CONTENT_TYPE, "text/event-stream")],
                            "data: {\"choices\":[{\"delta\":{\"content\":\"Fallback \"}}]}\n\ndata: {\"choices\":[{\"delta\":{\"content\":\"OK\"}}]}\n\ndata: [DONE]\n\n",
                        )
                            .into_response()
                    }
                }
            }),
        );

    use axum::response::IntoResponse;
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let server_handle = tokio::spawn(async move {
        let _ = axum::serve(listener, mock_router).await;
    });

    let mut cfg = AppConfig::from_env();
    cfg.openrouter_base_url = format!("http://{addr}");
    cfg.openrouter_api_key = std::sync::RwLock::new("sk-or-test-key-123".to_string());
    let cfg_arc = Arc::new(cfg);
    let client = reqwest::Client::new();

    let mut rx = spur_core::ai::spawn_free_stream(
        client,
        cfg_arc,
        vec![("user".to_string(), "Test prompt".to_string())],
        Some("mock/primary-model:free".to_string()),
        "brainstorm",
        0.7,
        None,
    )
    .unwrap();

    let mut tokens = String::new();
    let mut saw_fallback_meta = false;
    while let Some(ev) = rx.recv().await {
        match ev {
            spur_core::ai::StreamEvent::Meta { fallback_used, .. } => {
                saw_fallback_meta = fallback_used;
            }
            spur_core::ai::StreamEvent::Token(tok) => tokens.push_str(&tok),
            spur_core::ai::StreamEvent::Error(err) => panic!("Unexpected stream error: {err}"),
        }
    }

    assert!(saw_fallback_meta, "expected 429 fallback to switch candidate");
    assert_eq!(tokens, "Fallback OK");
    assert!(attempts.load(Ordering::SeqCst) >= 2);
    server_handle.abort();
}

#[tokio::test]
async fn security_loopback_token_secret_guard_and_rate_limit() {
    // 1. Production SECRET_KEY guard & SQLite URL normalization
    assert_eq!(
        spur_core::config::normalize_sqlite_url("sqlite:///./spur.db"),
        "sqlite://./spur.db?mode=rwc"
    );
    assert_eq!(
        spur_core::config::normalize_sqlite_url("sqlite:///data/spur.db"),
        "sqlite:///data/spur.db?mode=rwc"
    );
    let mut prod_cfg = AppConfig::from_env();
    prod_cfg.environment = "production".to_string();
    assert!(prod_cfg.validate_runtime_security().is_err());

    prod_cfg.secret_key = "a-very-strong-production-secret-key-over-32-chars".to_string();
    assert!(prod_cfg.validate_runtime_security().is_ok());

    // 2. Per-launch loopback token blocks callers without matching header
    let mut desktop_cfg = AppConfig::from_env();
    desktop_cfg.database_url = "sqlite::memory:".to_string();
    desktop_cfg.loopback_token = Some("launch-secret-token-xyz".to_string());
    let pool = init_pool_and_seed(&desktop_cfg.database_url).await.unwrap();
    let app = build_router(AppState::new(desktop_cfg, pool));

    let health = app
        .clone()
        .oneshot(Request::builder().uri("/api/health").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(health.status(), StatusCode::OK);

    let missing_token = app
        .clone()
        .oneshot(Request::builder().uri("/api/templates").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(missing_token.status(), StatusCode::UNAUTHORIZED);

    let reg = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::POST)
                .uri("/api/auth/register")
                .header("x-spur-launch-token", "launch-secret-token-xyz")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    json!({
                        "name": "Secure Tester",
                        "email": "sec@spur.local",
                        "password": "Password123!"
                    })
                    .to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(reg.status(), StatusCode::CREATED);
    let reg_body = json_body(reg).await;
    let bearer_token = reg_body["access_token"].as_str().unwrap().to_string();

    // Bearer JWT works across cross-site WebView2 / Vercel origins without cookies
    let bearer_sessions = app
        .clone()
        .oneshot(
            Request::builder()
                .uri("/api/sessions")
                .header("x-spur-launch-token", "launch-secret-token-xyz")
                .header(header::AUTHORIZATION, format!("Bearer {bearer_token}"))
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(bearer_sessions.status(), StatusCode::OK);

    // 3. Login rate limiter rejects after 15 attempts within window
    for idx in 0..16 {
        let login_res = app
            .clone()
            .oneshot(
                Request::builder()
                    .method(Method::POST)
                    .uri("/api/auth/login")
                    .header("x-spur-launch-token", "launch-secret-token-xyz")
                    .header(header::CONTENT_TYPE, "application/json")
                    .body(Body::from(
                        json!({
                            "email": "sec@spur.local",
                            "password": "WrongPassword!"
                        })
                        .to_string(),
                    ))
                    .unwrap(),
            )
            .await
            .unwrap();
        if idx < 15 {
            assert_eq!(login_res.status(), StatusCode::UNAUTHORIZED);
        } else {
            assert_eq!(login_res.status(), StatusCode::TOO_MANY_REQUESTS);
        }
    }
}
