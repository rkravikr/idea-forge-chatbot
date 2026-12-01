use axum::{extract::State, Json};

use crate::{models::HealthResponse, AppState};

pub async fn health_check(State(state): State<AppState>) -> Json<HealthResponse> {
    let db_ok = sqlx::query_scalar::<_, i64>("SELECT 1")
        .fetch_one(&state.pool)
        .await
        .is_ok();

    Json(HealthResponse {
        status: if db_ok { "ok".into() } else { "degraded".into() },
        app: state.config.app_name.clone(),
        environment: state.config.environment.clone(),
        database: if db_ok {
            "connected".into()
        } else {
            "unavailable".into()
        },
    })
}
