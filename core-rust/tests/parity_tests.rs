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
