use futures_util::StreamExt;
use reqwest::Client;
use serde::Deserialize;
use serde_json::{json, Value};
use std::sync::Arc;
use tokio::sync::mpsc;

use crate::{config::AppConfig, error::AppError, models::FreeModelInfo};

pub const FREE_ROUTER_MODEL: &str = "openrouter/free";

pub fn fallback_free_catalog() -> Vec<FreeModelInfo> {
    vec![
        FreeModelInfo {
            id: "nvidia/nemotron-3-ultra-550b-a55b:free".into(),
            name: "NVIDIA: Nemotron 3 Ultra (free)".into(),
            tier: "S".into(),
            context_length: Some(1_000_000),
            summary: "Flagship 550B reasoning & deep creative synthesis (1M context)".into(),
            is_free_verified: true,
        },
        FreeModelInfo {
            id: "google/gemma-4-31b-it:free".into(),
            name: "Google: Gemma 4 31B (free)".into(),
            tier: "S".into(),
            context_length: Some(262_144),
            summary: "Google Gemma 4 31B — fast, articulate ideation & templates".into(),
            is_free_verified: true,
        },
        FreeModelInfo {
            id: "nvidia/nemotron-3.5-super-vl:free".into(),
            name: "NVIDIA: Nemotron 3.5 Super VL (free)".into(),
            tier: "A".into(),
            context_length: Some(1_000_000),
            summary: "High-capacity general brainstorming & structured outputs (1M context)".into(),
            is_free_verified: true,
        },
        FreeModelInfo {
            id: "google/gemma-4-26b-a4b-it:free".into(),
            name: "Google: Gemma 4 26B A4B (free)".into(),
            tier: "A".into(),
            context_length: Some(262_144),
            summary: "MoE Gemma 4 26B — crisp, low-latency brainstorming".into(),
            is_free_verified: true,
        },
        FreeModelInfo {
            id: "nvidia/nemotron-3.5-lightning:free".into(),
            name: "NVIDIA: Nemotron 3.5 Lightning (free)".into(),
            tier: "A".into(),
            context_length: Some(1_000_000),
            summary: "Fast long-context ideation and iterative chat (1M context)".into(),
            is_free_verified: true,
        },
        FreeModelInfo {
            id: FREE_ROUTER_MODEL.into(),
            name: "Free Models Router".into(),
            tier: "Auto".into(),
            context_length: Some(200_000),
            summary: "OpenRouter managed free-only router fallback".into(),
            is_free_verified: true,
        },
    ]
}

fn ranked_metadata(id: &str) -> Option<(&'static str, &'static str)> {
    match id {
        "nvidia/nemotron-3-ultra-550b-a55b:free" => Some((
            "S",
            "Flagship 550B reasoning & deep creative synthesis (1M context)",
        )),
        "google/gemma-4-31b-it:free" => {
            Some(("S", "Google Gemma 4 31B — fast, articulate ideation & templates"))
        }
        "nvidia/nemotron-3.5-super-vl:free" => Some((
            "A",
            "High-capacity general brainstorming & structured outputs (1M context)",
        )),
        "google/gemma-4-26b-a4b-it:free" => {
            Some(("A", "MoE Gemma 4 26B — crisp, low-latency brainstorming"))
        }
        "nvidia/nemotron-3.5-lightning:free" => {
            Some(("A", "Fast long-context ideation and iterative chat (1M context)"))
        }
        "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free" => {
            Some(("A", "Compact reasoning specialist for analytical challenges"))
        }
        FREE_ROUTER_MODEL => Some(("Auto", "OpenRouter managed free-only router fallback")),
        _ => None,
    }
}

/// Hard safety check blocking any non-free model before calling OpenRouter.
pub fn validate_free_model_id(requested: Option<&str>, config: &AppConfig) -> Result<String, AppError> {
    let raw = requested.unwrap_or(&config.default_model).trim();
    if raw.is_empty() || raw.eq_ignore_ascii_case("auto") {
        return Ok("auto".to_string());
    }
    if raw == FREE_ROUTER_MODEL || raw.ends_with(":free") {
        return Ok(raw.to_string());
    }
    Err(AppError::BadRequest(format!(
        "Paid or non-free model '{raw}' is blocked. Only ':free', '{FREE_ROUTER_MODEL}', or 'auto' models are permitted."
    )))
}

fn candidate_order(requested_model: &str, task_type: &str) -> Vec<String> {
    let pool: Vec<&str> = match task_type {
        "challenge" => vec![
            "nvidia/nemotron-3-ultra-550b-a55b:free",
            "google/gemma-4-31b-it:free",
            "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
            FREE_ROUTER_MODEL,
        ],
        "general" => vec![
            "google/gemma-4-31b-it:free",
            "google/gemma-4-26b-a4b-it:free",
            "nvidia/nemotron-3.5-lightning:free",
            "nvidia/nemotron-3.5-super-vl:free",
            FREE_ROUTER_MODEL,
        ],
        _ => vec![
            "nvidia/nemotron-3-ultra-550b-a55b:free",
            "google/gemma-4-31b-it:free",
            "nvidia/nemotron-3.5-super-vl:free",
            "google/gemma-4-26b-a4b-it:free",
            "nvidia/nemotron-3.5-lightning:free",
            FREE_ROUTER_MODEL,
        ],
    };

    if requested_model == "auto" {
        return pool.into_iter().map(String::from).collect();
    }
    let mut ordered = vec![requested_model.to_string()];
    for item in pool {
        if item != requested_model {
            ordered.push(item.to_string());
        }
    }
    ordered
}

#[derive(Debug, Deserialize)]
struct OpenRouterModelRaw {
    id: String,
    #[serde(default)]
    name: Option<String>,
    #[serde(default)]
    context_length: Option<i64>,
    #[serde(default)]
    pricing: Option<Value>,
}

fn is_zero_price(val: Option<&Value>) -> bool {
    let Some(v) = val else {
        return false;
    };
    if let Some(s) = v.as_str() {
        return s.trim().parse::<f64>().is_ok_and(|n| n == 0.0);
    }
    if let Some(n) = v.as_f64() {
        return n == 0.0;
    }
    false
}

pub async fn fetch_live_free_models(
    client: &Client,
    config: &AppConfig,
) -> Result<Vec<FreeModelInfo>, String> {
    let url = format!("{}/models", config.openrouter_base_url);
    let mut req = client.get(url);
    let api_key = config.openrouter_key();
    if !api_key.is_empty() {
        req = req.bearer_auth(api_key);
    }
    let resp = req
        .send()
        .await
        .map_err(|e| format!("Network error reaching OpenRouter: {e}"))?;
    if !resp.status().is_success() {
        return Err(format!("OpenRouter returned HTTP {}", resp.status()));
    }
    let payload: Value = resp
        .json()
        .await
        .map_err(|e| format!("Invalid OpenRouter models JSON: {e}"))?;
    let rows = payload
        .get("data")
        .and_then(|v| v.as_array())
        .ok_or_else(|| "Missing models data array".to_string())?;

    let mut list = Vec::new();
    for raw in rows {
        let Ok(item) = serde_json::from_value::<OpenRouterModelRaw>(raw.clone()) else {
            continue;
        };
        if !item.id.ends_with(":free") && item.id != FREE_ROUTER_MODEL {
            continue;
        }
        let prompt_zero = is_zero_price(item.pricing.as_ref().and_then(|p| p.get("prompt")));
        let comp_zero = is_zero_price(item.pricing.as_ref().and_then(|p| p.get("completion")));
        if !(prompt_zero && comp_zero) {
            continue;
        }
        let (tier, summary) = ranked_metadata(&item.id)
            .unwrap_or(("B", "Verified $0/$0 free OpenRouter model"));
        list.push(FreeModelInfo {
            id: item.id.clone(),
            name: item.name.unwrap_or(item.id),
            tier: tier.to_string(),
            context_length: item.context_length,
            summary: summary.to_string(),
            is_free_verified: true,
        });
    }
    if list.is_empty() {
        return Ok(fallback_free_catalog());
    }
    list.sort_by_key(|m| match m.tier.as_str() {
        "Auto" => 0,
        "S" => 1,
        "A" => 2,
        _ => 3,
    });
    Ok(list)
}

fn resolve_api_key(config: &AppConfig, api_key_override: Option<&str>) -> String {
    api_key_override
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_string)
        .unwrap_or_else(|| config.openrouter_key())
}

pub enum StreamEvent {
    Meta { model: String, fallback_used: bool },
    Token(String),
    Error(String),
}

pub fn spawn_free_stream(
    client: Client,
    config: Arc<AppConfig>,
    messages: Vec<(String, String)>,
    requested_model: Option<String>,
    task_type: &'static str,
    temperature: f32,
    api_key_override: Option<&str>,
) -> Result<mpsc::Receiver<StreamEvent>, AppError> {
    let validated = validate_free_model_id(requested_model.as_deref(), &config)?;
    let api_key = resolve_api_key(&config, api_key_override);
    if api_key.is_empty() {
        return Err(AppError::ServiceUnavailable(
            "OPENROUTER_API_KEY is not configured. Add your free OpenRouter key in Account Creation, Settings, or .env.".into(),
        ));
    }

    let candidates = candidate_order(&validated, task_type);
    let url = format!("{}/chat/completions", config.openrouter_base_url);
    let json_msgs: Vec<Value> = messages
        .into_iter()
        .map(|(role, content)| json!({ "role": role, "content": content }))
        .collect();

    let (tx, rx) = mpsc::channel(128);
    tokio::spawn(async move {
        let mut last_error = String::from("All free models failed to respond");
        for (idx, model) in candidates.iter().enumerate() {
            let body = json!({
                "model": model,
                "messages": json_msgs,
                "temperature": temperature,
                "stream": true,
            });
            let resp = match client
                .post(&url)
                .bearer_auth(&api_key)
                .header("HTTP-Referer", "https://spur.studio")
                .header("X-Title", &config.app_name)
                .json(&body)
                .send()
                .await
            {
                Ok(r) => r,
                Err(e) => {
                    last_error = format!("Request failed for {model}: {e}");
                    continue;
                }
            };

            if !resp.status().is_success() {
                last_error = format!("Provider returned HTTP {} for {model}", resp.status());
                continue;
            }

            let fallback_used = idx > 0;
            if tx
                .send(StreamEvent::Meta {
                    model: model.clone(),
                    fallback_used,
                })
                .await
                .is_err()
            {
                return;
            }

            let mut byte_stream = resp.bytes_stream();
            let mut buffer = String::new();
            let mut emitted_any = false;

            while let Some(chunk_res) = byte_stream.next().await {
                let Ok(bytes) = chunk_res else {
                    break;
                };
                buffer.push_str(&String::from_utf8_lossy(&bytes));
                while let Some(pos) = buffer.find('\n') {
                    let line = buffer[..pos].trim().to_string();
                    buffer.drain(..=pos);
                    if let Some(data) = line.strip_prefix("data:") {
                        let data = data.trim();
                        if data == "[DONE]" {
                            if emitted_any {
                                return;
                            }
                            break;
                        }
                        if let Ok(parsed) = serde_json::from_str::<Value>(data) {
                            if let Some(content) = parsed
                                .get("choices")
                                .and_then(|c| c.get(0))
                                .and_then(|c| c.get("delta"))
                                .and_then(|d| d.get("content"))
                                .and_then(|c| c.as_str())
                            {
                                if !content.is_empty() {
                                    emitted_any = true;
                                    if tx.send(StreamEvent::Token(content.to_string())).await.is_err() {
                                        return;
                                    }
                                }
                            }
                        }
                    }
                }
            }
            if emitted_any {
                return;
            }
        }
        let _ = tx.send(StreamEvent::Error(last_error)).await;
    });

    Ok(rx)
}

pub async fn complete_free(
    client: &Client,
    config: &AppConfig,
    messages: Vec<(String, String)>,
    requested_model: Option<&str>,
    task_type: &str,
    temperature: f32,
    api_key_override: Option<&str>,
    max_tokens: Option<u32>,
) -> Result<(String, String, bool), AppError> {
    let validated = validate_free_model_id(requested_model, config)?;
    let api_key = resolve_api_key(config, api_key_override);
    if api_key.is_empty() {
        return Err(AppError::ServiceUnavailable(
            "OPENROUTER_API_KEY is not configured.".into(),
        ));
    }

    let candidates = candidate_order(&validated, task_type);
    let url = format!("{}/chat/completions", config.openrouter_base_url);
    let json_msgs: Vec<Value> = messages
        .into_iter()
        .map(|(role, content)| json!({ "role": role, "content": content }))
        .collect();

    let mut last_error = String::from("No free models succeeded");
    for (idx, model) in candidates.iter().enumerate() {
        let mut body = json!({
            "model": model,
            "messages": json_msgs,
            "temperature": temperature,
            "stream": false,
        });
        if let Some(limit) = max_tokens {
            body["max_tokens"] = json!(limit);
        }
        let resp = match client
            .post(&url)
            .bearer_auth(&api_key)
            .header("HTTP-Referer", "https://spur.studio")
            .header("X-Title", &config.app_name)
            .json(&body)
            .send()
            .await
        {
            Ok(r) => r,
            Err(e) => {
                last_error = format!("Network error ({model}): {e}");
                continue;
            }
        };

        if !resp.status().is_success() {
            last_error = format!("HTTP {} from {model}", resp.status());
            continue;
        }
        let Ok(payload) = resp.json::<Value>().await else {
            last_error = format!("Invalid JSON response from {model}");
            continue;
        };
        if let Some(text) = payload
            .get("choices")
            .and_then(|c| c.get(0))
            .and_then(|c| c.get("message"))
            .and_then(|m| m.get("content"))
            .and_then(|c| c.as_str())
        {
            let trimmed = text.trim().to_string();
            if !trimmed.is_empty() {
                return Ok((trimmed, model.clone(), idx > 0));
            }
        }
    }

    Err(AppError::BadGateway(last_error))
}

const MAX_CHAT_TITLE_WORDS: usize = 5;

fn is_small_title_word(word: &str) -> bool {
    matches!(
        word,
        "a" | "an"
            | "and"
            | "as"
            | "at"
            | "by"
            | "for"
            | "from"
            | "in"
            | "into"
            | "of"
            | "on"
            | "or"
            | "the"
            | "to"
            | "with"
            | "about"
    )
}

fn format_title_word(word: &str, is_first: bool) -> String {
    let lower = word.to_lowercase();
    let acronym = match lower.as_str() {
        "ai" => Some("AI"),
        "api" => Some("API"),
        "apis" => Some("APIs"),
        "b2b" => Some("B2B"),
        "b2c" => Some("B2C"),
        "cli" => Some("CLI"),
        "css" => Some("CSS"),
        "db" => Some("DB"),
        "fastapi" => Some("FastAPI"),
        "html" => Some("HTML"),
        "ios" => Some("iOS"),
        "js" => Some("JS"),
        "json" => Some("JSON"),
        "llm" => Some("LLM"),
        "llms" => Some("LLMs"),
        "ml" => Some("ML"),
        "mvp" => Some("MVP"),
        "nextjs" => Some("Next.js"),
        "pdf" => Some("PDF"),
        "saas" => Some("SaaS"),
        "seo" => Some("SEO"),
        "sql" => Some("SQL"),
        "sqlite" => Some("SQLite"),
        "sse" => Some("SSE"),
        "ts" => Some("TS"),
        "ui" => Some("UI"),
        "ux" => Some("UX"),
        _ => None,
    };
    if let Some(hit) = acronym {
        return hit.to_string();
    }
    if word.contains('-') {
        return word
            .split('-')
            .enumerate()
            .map(|(idx, part)| format_title_word(part, is_first && idx == 0))
            .collect::<Vec<_>>()
            .join("-");
    }
    if !is_first && is_small_title_word(&lower) {
        return lower;
    }
    if word.chars().skip(1).any(|c| c.is_uppercase()) {
        return word.to_string();
    }
    let mut chars = word.chars();
    match chars.next() {
        Some(first) => format!("{}{}", first.to_uppercase(), chars.as_str().to_lowercase()),
        None => String::new(),
    }
}

fn format_concise_title(raw: &str) -> String {
    let cleaned = raw
        .trim_matches(|c: char| matches!(c, '"' | '\'' | '`' | '#' | '*' | '-' | ':' | '•'))
        .trim_end_matches(|c: char| matches!(c, '.' | '!' | '?' | ':' | ';'))
        .trim();
    if cleaned.is_empty() {
        return String::new();
    }
    let mut words: Vec<String> = cleaned
        .split_whitespace()
        .map(|w| w.trim_matches(|c: char| matches!(c, '"' | '\'' | '`' | '*')).to_string())
        .filter(|w| !w.is_empty())
        .take(MAX_CHAT_TITLE_WORDS)
        .collect();
    while words.len() > 2
        && words
            .last()
            .is_some_and(|w| is_small_title_word(&w.to_lowercase()))
    {
        words.pop();
    }
    let formatted = words
        .iter()
        .enumerate()
        .map(|(idx, w)| format_title_word(w, idx == 0))
        .collect::<Vec<_>>()
        .join(" ");
    if formatted.chars().count() <= 56 {
        formatted
    } else {
        format!("{}...", formatted.chars().take(53).collect::<String>().trim_end())
    }
}

fn strip_think_blocks(raw: &str) -> String {
    let mut out = raw.to_string();
    while let Some(start) = out.find("<think>") {
        if let Some(end_rel) = out[start..].find("</think>") {
            out.replace_range(start..start + end_rel + 8, "");
        } else {
            out.truncate(start);
            break;
        }
    }
    out
}

pub fn sanitize_ai_chat_title(raw: &str) -> Option<String> {
    let stripped = strip_think_blocks(raw);
    let first_line = stripped
        .lines()
        .map(str::trim)
        .find(|line| !line.is_empty())?;
    let mut candidate = first_line
        .trim_matches(|c: char| matches!(c, '"' | '\'' | '`' | '#' | '*' | '-' | '•'))
        .trim();
    for prefix in ["title:", "topic:", "chat title:", "summary:"] {
        if candidate.to_lowercase().starts_with(prefix) {
            candidate = candidate[prefix.len()..].trim();
        }
    }
    let formatted = format_concise_title(candidate);
    if formatted.is_empty() {
        None
    } else {
        Some(formatted)
    }
}

/// Immediately derive a ChatGPT/Claude-style 2-5 word topic title before or if AI titling finishes.
pub fn derive_concise_session_title(message: &str) -> String {
    let single_line: String = message.split_whitespace().collect::<Vec<_>>().join(" ");
    if single_line.is_empty() {
        return "New Conversation".into();
    }
    let mut topic = single_line
        .trim_matches(|c: char| matches!(c, ' ' | '"' | '\'' | '`'))
        .to_string();

    let filler_prefixes = [
        "hey ", "hi ", "hello ", "yo ", "please ", "pls ", "can you ", "could you ",
        "would you ", "will you ", "help me with ", "help me ", "i need help with ",
        "i need ", "i want to ", "i want ", "give me ", "suggest ", "generate ",
        "brainstorm ideas for ", "brainstorm about ", "brainstorm for ", "brainstorm ",
        "let's talk about ", "lets talk about ", "let's ", "lets ",
        "tell me about ", "how do i ", "how can i ", "what are ",
        "some ideas for ", "ideas for ", "ideas about ", "ideas on ",
        "topics for ", "suggestions for ", "my ", "an ", "a ", "the ",
    ];

    for _ in 0..5 {
        let lower = topic.to_lowercase();
        let mut changed = false;
        for prefix in filler_prefixes {
            if lower.starts_with(prefix) {
                topic = topic[prefix.len()..].trim_start_matches([' ', ',', ':', '-']).to_string();
                changed = true;
                break;
            }
        }
        if !changed {
            break;
        }
    }

    let chosen = if topic.trim().is_empty() {
        single_line.as_str()
    } else {
        topic.as_str()
    };
    let formatted = format_concise_title(chosen);
    if formatted.is_empty() {
        "New Conversation".into()
    } else {
        formatted
    }
}

pub async fn generate_session_title(
    client: &Client,
    config: &AppConfig,
    user_message: &str,
    assistant_reply: &str,
    requested_model: Option<&str>,
    api_key_override: Option<&str>,
) -> Option<String> {
    let prompt_user = format!(
        "User message: {}\n\nAssistant opening: {}",
        user_message.chars().take(500).collect::<String>(),
        assistant_reply.chars().take(350).collect::<String>()
    );
    let msgs = vec![
        (
            "system".to_string(),
            "Name this chat like ChatGPT or Claude sidebar titles. Summarize the core topic discussed in 2 to 5 words MAXIMUM (never exceed 5 words). Use clean Title Case noun phrases (e.g. 'SaaS Pricing Tier Strategy', 'Eco Coffee Packaging Concepts', 'Rust Desktop Auto Updater'). Output ONLY the plain title — no quotes, no markdown, no prefixes like 'Title:', and no trailing punctuation.".to_string(),
        ),
        ("user".to_string(), prompt_user),
    ];

    let (raw, _, _) = complete_free(
        client,
        config,
        msgs,
        requested_model,
        "general",
        0.2,
        api_key_override,
        Some(80),
    )
    .await
    .ok()?;
    sanitize_ai_chat_title(&raw)
}
