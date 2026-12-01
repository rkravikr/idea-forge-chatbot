use axum::{
    extract::{Path, Query, State},
    http::{header, HeaderMap, StatusCode},
    response::IntoResponse,
    Json,
};
use serde::Deserialize;
use serde_json::json;

use crate::{
    auth::AuthUser,
    db::parse_uuid,
    error::AppError,
    models::{IdeaStatus, MessageRole},
    routes::{chat::load_session_messages, ideas::load_session_ideas, sessions::load_owned_session},
    AppState,
};

#[derive(Debug, Deserialize)]
pub struct ExportQuery {
    #[serde(default)]
    pub include_archived: bool,
}

fn export_filename(app_name: &str, title: &str, ext: &str) -> String {
    let app_slug = slugify(app_name, "spur");
    let title_slug: String = slugify(title, "brainstorm").chars().take(48).collect();
    format!("{app_slug}-{title_slug}.{}", ext.trim_start_matches('.').to_lowercase())
}

fn slugify(raw: &str, fallback: &str) -> String {
    let mut out = String::new();
    let mut prev_dash = true;
    for ch in raw.chars() {
        if ch.is_ascii_alphanumeric() {
            out.push(ch.to_ascii_lowercase());
            prev_dash = false;
        } else if !prev_dash {
            out.push('-');
            prev_dash = true;
        }
    }
    let trimmed = out.trim_matches('-').to_string();
    if trimmed.is_empty() {
        fallback.to_string()
    } else {
        trimmed
    }
}

pub async fn export_markdown(
    AuthUser(user): AuthUser,
    State(state): State<AppState>,
    Path(session_id): Path<String>,
    Query(query): Query<ExportQuery>,
) -> Result<impl IntoResponse, AppError> {
    let sid = parse_uuid(&session_id)?;
    let session = load_owned_session(&state, sid, user.id).await?;
    let messages = load_session_messages(&state, sid).await?;
    let ideas: Vec<_> = load_session_ideas(&state, sid)
        .await?
        .into_iter()
        .filter(|i| query.include_archived || i.status != IdeaStatus::Archived)
        .collect();

    let mut md = format!(
        "# {}\n\n- **App:** {}\n- **Framework:** {}\n- **Model:** {}\n- **Total Ideas:** {}\n\n---\n\n## Idea Board\n\n",
        session.title,
        state.config.app_name,
        session.framework.as_str(),
        session.model,
        ideas.len()
    );

    if ideas.is_empty() {
        md.push_str("_No ideas captured yet._\n\n");
    } else {
        for idea in &ideas {
            let prio = idea.priority.map(|p| format!(" · P{p}")).unwrap_or_default();
            let cat = idea.category.as_deref().unwrap_or("General");
            md.push_str(&format!(
                "### {} (`{}` · {}{})\n\n{}\n\n",
                idea.title,
                idea.status.label(),
                cat,
                prio,
                idea.description.as_deref().unwrap_or("")
            ));
        }
    }

    md.push_str("---\n\n## Conversation Transcript\n\n");
    for msg in &messages {
        let speaker = match msg.role {
            MessageRole::User => "User",
            MessageRole::Assistant => &state.config.app_name,
            MessageRole::System => "System",
        };
        md.push_str(&format!("### {speaker}\n\n{}\n\n", msg.content));
    }

    let fname = export_filename(&state.config.app_name, &session.title, "md");
    let mut headers = HeaderMap::new();
    headers.insert(
        header::CONTENT_TYPE,
        "text/markdown; charset=utf-8".parse().unwrap(),
    );
    headers.insert(
        header::CONTENT_DISPOSITION,
        format!("attachment; filename=\"{fname}\"").parse().unwrap(),
    );
    Ok((StatusCode::OK, headers, md))
}

pub async fn export_json(
    AuthUser(user): AuthUser,
    State(state): State<AppState>,
    Path(session_id): Path<String>,
    Query(query): Query<ExportQuery>,
) -> Result<impl IntoResponse, AppError> {
    let sid = parse_uuid(&session_id)?;
    let session = load_owned_session(&state, sid, user.id).await?;
    let messages = load_session_messages(&state, sid).await?;
    let ideas: Vec<_> = load_session_ideas(&state, sid)
        .await?
        .into_iter()
        .filter(|i| query.include_archived || i.status != IdeaStatus::Archived)
        .collect();

    let payload = json!({
        "app": state.config.app_name,
        "exported_at": chrono::Utc::now(),
        "session": session,
        "ideas": ideas,
        "messages": messages,
    });

    let fname = export_filename(&state.config.app_name, &session.title, "json");
    let mut headers = HeaderMap::new();
    headers.insert(
        header::CONTENT_DISPOSITION,
        format!("attachment; filename=\"{fname}\"").parse().unwrap(),
    );
    Ok((StatusCode::OK, headers, Json(payload)))
}

fn pdf_safe_text(raw: &str) -> String {
    let replaced = raw
        .replace('—', "--")
        .replace('–', "-")
        .replace('→', "->")
        .replace('•', "-")
        .replace('…', "...");
    replaced
        .chars()
        .map(|c| if c.is_ascii() && !c.is_control() { c } else { ' ' })
        .collect()
}

fn pdf_escape(raw: &str) -> String {
    pdf_safe_text(raw)
        .replace('\\', "\\\\")
        .replace('(', "\\(")
        .replace(')', "\\)")
}

fn wrap_lines(text: &str, max_chars: usize) -> Vec<String> {
    let mut lines = Vec::new();
    for para in text.lines() {
        let mut current = String::new();
        for word in para.split_whitespace() {
            if current.len() + word.len() + 1 > max_chars && !current.is_empty() {
                lines.push(current);
                current = word.to_string();
            } else {
                if !current.is_empty() {
                    current.push(' ');
                }
                current.push_str(word);
            }
        }
        lines.push(current);
    }
    lines
}

/// Pure-Rust Type1 Helvetica PDF 1.4 generator requiring zero external system font files.
fn build_simple_pdf(title: &str, body_lines: &[String]) -> Vec<u8> {
    let mut stream = String::from("BT\n/F1 16 Tf\n50 750 Td\n");
    stream.push_str(&format!("({}) Tj\n", pdf_escape(title)));
    stream.push_str("/F1 10 Tf\n0 -24 Td\n");

    let mut y = 726;
    for line in body_lines {
        if y < 60 {
            break;
        }
        stream.push_str(&format!("({}) Tj\n0 -14 Td\n", pdf_escape(line)));
        y -= 14;
    }
    stream.push_str("ET\n");

    let obj1 = "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n";
    let obj2 = "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n";
    let obj3 = "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n";
    let obj4 = format!(
        "4 0 obj\n<< /Length {} >>\nstream\n{}endstream\nendobj\n",
        stream.len(),
        stream
    );
    let obj5 = "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n";

    let mut pdf = String::from("%PDF-1.4\n");
    let mut offsets = Vec::new();
    for obj in [obj1, obj2, obj3, &obj4, obj5] {
        offsets.push(pdf.len());
        pdf.push_str(obj);
    }
    let xref_offset = pdf.len();
    pdf.push_str("xref\n0 6\n0000000000 65535 f \n");
    for off in offsets {
        pdf.push_str(&format!("{off:010} 00000 n \n"));
    }
    pdf.push_str(&format!(
        "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n{xref_offset}\n%%EOF\n"
    ));
    pdf.into_bytes()
}

pub async fn export_pdf(
    AuthUser(user): AuthUser,
    State(state): State<AppState>,
    Path(session_id): Path<String>,
    Query(query): Query<ExportQuery>,
) -> Result<impl IntoResponse, AppError> {
    let sid = parse_uuid(&session_id)?;
    let session = load_owned_session(&state, sid, user.id).await?;
    let messages = load_session_messages(&state, sid).await?;
    let ideas: Vec<_> = load_session_ideas(&state, sid)
        .await?
        .into_iter()
        .filter(|i| query.include_archived || i.status != IdeaStatus::Archived)
        .collect();

    let mut lines = vec![
        format!("Framework: {} | Model: {}", session.framework.as_str(), session.model),
        format!("Ideas: {} | Messages: {}", ideas.len(), messages.len()),
        "".into(),
        "IDEA BOARD".into(),
    ];
    for idea in &ideas {
        lines.push(format!("- [{}] {}", idea.status.label(), idea.title));
        if let Some(ref d) = idea.description {
            lines.extend(wrap_lines(d, 86));
        }
    }
    lines.push("".into());
    lines.push("CONVERSATION TRANSCRIPT".into());
    for msg in &messages {
        lines.push(format!("[{}]", msg.role.as_str().to_uppercase()));
        lines.extend(wrap_lines(&msg.content, 86));
    }

    let bytes = build_simple_pdf(&session.title, &lines);
    let fname = export_filename(&state.config.app_name, &session.title, "pdf");
    let mut headers = HeaderMap::new();
    headers.insert(header::CONTENT_TYPE, "application/pdf".parse().unwrap());
    headers.insert(
        header::CONTENT_DISPOSITION,
        format!("attachment; filename=\"{fname}\"").parse().unwrap(),
    );
    Ok((StatusCode::OK, headers, bytes))
}
