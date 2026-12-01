use std::sync::RwLock;
use spur_core::{build_router, init_pool_and_seed, AppConfig, AppState};
use tauri::{Manager, WebviewUrl, WebviewWindowBuilder};

/// Bootstraps an embedded spur-core Axum loopback server backed by AppData SQLite,
/// injects its port into the WebView, and registers the signed updater plugin.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_process::init())
        .setup(|app| {
            #[cfg(desktop)]
            app.handle()
                .plugin(tauri_plugin_updater::Builder::new().build())?;

            let app_data_dir = app
                .path()
                .app_data_dir()
                .unwrap_or_else(|_| std::env::temp_dir().join("spur"));
            let _ = std::fs::create_dir_all(&app_data_dir);

            let db_path = app_data_dir.join("spur.db");
            let key_path = app_data_dir.join("openrouter.key");
            let secret_path = app_data_dir.join("jwt.secret");

            let saved_key = std::fs::read_to_string(&key_path)
                .ok()
                .map(|s| s.trim().to_string())
                .filter(|s| !s.is_empty())
                .or_else(|| std::env::var("OPENROUTER_API_KEY").ok())
                .unwrap_or_default();

            let secret_key = match std::fs::read_to_string(&secret_path) {
                Ok(s) if s.trim().len() >= 32 => s.trim().to_string(),
                _ => {
                    let generated = format!(
                        "{}{}",
                        app.package_info().name,
                        std::time::SystemTime::now()
                            .duration_since(std::time::UNIX_EPOCH)
                            .map(|d| d.as_nanos())
                            .unwrap_or(1)
                    );
                    let padded = format!("{generated:0<36}");
                    let _ = std::fs::write(&secret_path, &padded);
                    padded
                }
            };

            let mut cfg = AppConfig::from_env();
            cfg.database_url = format!("sqlite://{}?mode=rwc", db_path.to_string_lossy().replace('\\', "/"));
            cfg.openrouter_api_key = RwLock::new(saved_key);
            cfg.key_file_path = Some(key_path);
            cfg.secret_key = secret_key;

            let port = tauri::async_runtime::block_on(async move {
                let pool = init_pool_and_seed(&cfg.database_url)
                    .await
                    .expect("Failed to initialize desktop SQLite DB");
                let state = AppState::new(cfg, pool);
                let router = build_router(state);

                let listener = tokio::net::TcpListener::bind("127.0.0.1:0")
                    .await
                    .expect("Failed to bind loopback API port");
                let bound_port = listener.local_addr().expect("local addr").port();

                tauri::async_runtime::spawn(async move {
                    if let Err(err) = axum::serve(listener, router).await {
                        eprintln!("Embedded Spur API server exited: {err}");
                    }
                });

                bound_port
            });

            let init_script = format!(
                "window.__SPUR_API_URL__ = 'http://127.0.0.1:{port}';"
            );

            let main_url = if cfg!(dev) {
                WebviewUrl::External("http://localhost:3000".parse().expect("valid dev url"))
            } else {
                WebviewUrl::App("index.html".into())
            };

            WebviewWindowBuilder::new(app, "main", main_url)
                .title("Spur — AI Brainstorming Studio")
                .inner_size(1280.0, 820.0)
                .min_inner_size(960.0, 640.0)
                .center()
                .initialization_script(&init_script)
                .build()?;

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running Spur desktop application");
}
