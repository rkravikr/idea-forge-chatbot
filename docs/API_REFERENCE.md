# Spur API Reference

All REST and SSE routes below are served identically by both `spur-core` (embedded inside **Spur Desktop**) and `spur-web-server`.

## Special Request Headers

- **`X-OpenRouter-Api-Key`** *(optional)*: Client-supplied OpenRouter key forwarded in-memory per request without server persistence.
- **`X-Spur-Launch-Token`** *(Desktop loopback only)*: Per-launch secret injected into the Tauri WebView and enforced by `require_loopback_token` middleware on all routes except `/health` and `/api/health`.

## Endpoints

| Domain | Endpoints | Description |
| :--- | :--- | :--- |
| **Health** | `GET /health`, `GET /api/health` | App identity (`Spur`), environment & SQLite connectivity check |
| **Auth & Profile** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET/PATCH /api/auth/me` | Bcrypt auth (rate-limited: `15` req/`60s`), `httpOnly` cookie + returned `access_token` (`Authorization: Bearer`) JWT sessions, display name & validated image avatar updates |
| **Models & Key** | `GET /api/models`, `GET /api/models/status`, `GET/PUT /api/settings/openrouter-key` | Verified `$0/$0` OpenRouter free catalog, API readiness & OS Keychain key management on Desktop |
| **Sessions** | `GET/POST /api/sessions`, `GET/PATCH/DELETE /api/sessions/{id}` | Create, pin, rename, archive, delete, search, and switch brainstorming workspaces |
| **Chat & AI** | `GET /api/sessions/{id}/messages`, `POST /api/chat/stream`, `POST /api/chat/refine` | Message history, SSE streaming (`meta`, `token`, `done`, `error`) with pre-token fallback & 2–5 word auto-titling, and idea refinement |
| **Ideas & Mind Map** | `GET/POST /api/sessions/{id}/ideas`, `POST .../ideas/extract`, `PATCH/DELETE /api/ideas/{id}`, `GET .../mindmap`, `POST .../mindmap/ai` | CRUD, AI/heuristic extraction, graph JSON, and AI thematic clustering |
| **Templates** | `GET/POST /api/templates`, `DELETE /api/templates/{id}` | 7 seeded built-in templates & user-authored custom templates |
| **Export** | `GET /api/export/{id}/markdown`, `GET /api/export/{id}/json`, `GET /api/export/{id}/pdf` | Download sanitized Markdown, JSON, and PDF reports |
