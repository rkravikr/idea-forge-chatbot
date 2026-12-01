use std::path::PathBuf;
use spur_core::{build_router, init_pool_and_seed, AppConfig, AppState};
use tower_http::services::{ServeDir, ServeFile};

#[tokio::main]
async fn main() {
    let _ = dotenvy::dotenv();

    let cfg = AppConfig::from_env();
    if let Err(reason) = cfg.validate_runtime_security() {
        eprintln!("Security configuration error: {reason}");
        std::process::exit(1);
    }
    let port: u16 = std::env::var("PORT")
        .or_else(|_| std::env::var("BACKEND_PORT"))
        .ok()
        .and_then(|v| v.parse().ok())
        .unwrap_or(3001);

    let pool = init_pool_and_seed(&cfg.database_url)
        .await
        .expect("Failed to initialize SQLite database");
    let state = AppState::new(cfg, pool);
    let mut router = build_router(state);

    // Optionally serve built Vite SPA directly when SPUR_SERVE_FRONTEND=1
    if std::env::var("SPUR_SERVE_FRONTEND").as_deref() == Ok("1") {
        let dist_dir = PathBuf::from(
            std::env::var("SPUR_FRONTEND_DIST").unwrap_or_else(|_| "./frontend/dist".to_string()),
        );
        let index_file = dist_dir.join("index.html");
        let spa_service = ServeDir::new(&dist_dir).not_found_service(ServeFile::new(index_file));
        router = router.fallback_service(spa_service);
    }

    let addr = format!("0.0.0.0:{port}");
    let listener = tokio::net::TcpListener::bind(&addr)
        .await
        .expect("Failed to bind Spur web server port");
    println!("Spur Rust web server listening on http://{addr}");
    axum::serve(listener, router).await.expect("Server failed");
}
