# Spur Architecture & Design Decisions

This document explains the architectural choices, security boundaries, and engineering tradeoffs behind **Spur** — a unified Web and Tauri 2.0 Desktop AI brainstorming studio.

---

## 1. Single Shared Rust Core (`spur-core`) vs. Dual Backends

**Decision:** Consolidate both Web and Desktop onto one shared Rust crate ([`core-rust/`](core-rust)) powering two thin targets:
- **[`src-tauri/`](src-tauri):** Native Windows Desktop shell spawning `spur-core` on an ephemeral `127.0.0.1:0` loopback port with OS Keychain storage and signed in-app auto-updates.
- **[`web-server/`](web-server):** Standalone `spur-web-server` binary for self-hosting or cloud deployment (Render, Railway, Fly.io) alongside a Vercel-hosted Vite SPA ([`frontend/`](frontend)).

**History & Tradeoff:** The project was originally prototyped with Python FastAPI + SQLAlchemy (`archive/python-backend` branch). Maintaining feature parity across Python and Rust doubled every change (such as chat auto-naming and header overrides) and risked behavioral drift. Consolidating onto `spur-core` eliminates duplicate business logic, embeds cleanly inside the desktop binary with zero runtime interpreter dependencies, and compiles down to a single static web binary via Docker.

```mermaid
flowchart LR
    UI["frontend/ (Vite 8 + React 19 + React Router)"]
    Desktop["src-tauri/ (Tauri 2.0 Shell + OS Keyring + Updater)"]
    Web["web-server/ (spur-web-server Axum Binary)"]
    Core["core-rust/ (spur-core: Auth, Guardrail, Prompts, Export, SQLite)"]
    OR["OpenRouter API ($0/:free Pool)"]

    UI <-->|"HTTP + SSE + X-Spur-Launch-Token"| Desktop
    UI <-->|"HTTP + SSE + X-OpenRouter-Api-Key"| Web
    Desktop --> Core
    Web --> Core
    Core -->|"Strict $0/$0 verified only"| OR
```

---

## 2. Why Server-Sent Events (SSE) Over WebSockets

**Decision:** Chat streaming uses `POST /api/chat/stream` returning `text/event-stream` (`meta`, `token`, `done`, `error` events).

**Rationale:**
- LLM token streams are unidirectional (server → client) once a turn is submitted.
- Standard `fetch` + `AbortController` works natively without managing WebSocket upgrade handshakes, ping/pong keepalive state machines, or sticky-session routing behind reverse proxies (Vercel, Render, Fly.io).
- Pre-stream validation errors (`400` blocked paid model, `401` auth, `503` missing API key) fail cleanly with standard HTTP status codes before opening an SSE stream.

---

## 3. Strict `$0` Free-Only Guardrail & Pre-Token Fallback

**Invariant:** Spur must never trigger paid inference on OpenRouter.

1. **Pre-Flight Validation (`validate_free_model_id`):** Every session, chat, refinement, extraction, and mind-map endpoint rejects model IDs unless they equal `"auto"`, `"openrouter/free"`, or end with `":free"`.
2. **Live Catalog `$0/$0` Verification (`filter_verified_free_models`):** Responses from OpenRouter `/models` are filtered to require both `:free`/`openrouter/free` naming **and** strictly zero `prompt` and `completion` pricing (`0.0`). Cached live results (`300s` TTL) feed `build_dynamic_candidates` so renamed or newly added free models are picked up without redeploying binaries.
3. **Pre-Token Fallback Only (`spawn_free_stream`):** Free-tier endpoints experience frequent HTTP `429` throttling. Before any token reaches the client, Spur cascades to the next verified free model. Once the **first token** is emitted, Spur commits to that model for the turn and surfaces any mid-stream drop as an explicit error instead of splicing two models together.

---

## 4. Security & Privacy Model

- **Desktop Loopback Authentication (`X-Spur-Launch-Token`):** On launch, [`src-tauri/src/lib.rs`](src-tauri/src/lib.rs) generates a random 64-char hex launch token, injects it into the WebView via `window.__SPUR_LAUNCH_TOKEN__`, and enforces it in Axum middleware (`require_loopback_token`) on all API routes (excluding `/health` and `OPTIONS` preflight). Other local processes or untrusted pages cannot call `127.0.0.1:<port>` APIs without the token.
- **Encrypted API Key Sync & OS Keyring:**
  - **Cross-Device Account Sync:** User-entered OpenRouter API keys are encrypted at rest with **AES-256-GCM** (per-record 96-bit random nonce, SHA-256 key derived from `SECRET_KEY`) in `users.openrouter_api_key_enc`, so signing in on Desktop, Laptop, or Mobile works seamlessly without re-entering keys.
  - **Desktop:** Also persisted in the OS Credential Manager (Windows Credential Locker / macOS Keychain / Linux Secret Service) via the `keyring` crate; legacy plaintext `openrouter.key` files are automatically migrated and removed on startup.
  - **Upstream Tradeoff:** Keys are never exposed unencrypted in logs or client listings, though third-party `:free` providers on OpenRouter may retain or review prompts under their own terms.
- **Dual Cookie + Bearer JWT Sessions:** `/api/auth/register` and `/api/auth/login` set an `httpOnly` cookie **and** return `access_token` (`Authorization: Bearer`), ensuring reliable authentication across cross-site Tauri WebView2 (`http://tauri.localhost` → `127.0.0.1`) and cross-origin Web deployments (Vercel → Render/Railway) even when third-party cookies are withheld.
- **Auth Rate Limiting & Secret Hygiene:**
  - `AuthRateLimiter` caps `/api/auth/login` and `/api/auth/register` per client/email sliding window (`15` requests / `60s`, returning HTTP `429`).
  - `validate_runtime_security()` refuses startup in `APP_ENV=production` if `SECRET_KEY` matches the dev placeholder or is shorter than 32 characters.

---

## 5. Production Deployment Layout

| Layer | Target | Notes |
| :--- | :--- | :--- |
| **Web Frontend** | Vercel (`frontend/`) | [`frontend/vercel.json`](frontend/vercel.json) rewrites client routes (`/chat/:id`, `/ideas/:id`, `/mindmap/:id`) to `index.html`; set `VITE_API_URL` to your Rust API origin. |
| **Web Backend** | Render / Railway / Fly.io | Built via root [`Dockerfile`](Dockerfile) running `spur-web-server`. Reads `$PORT` automatically; configure `APP_ENV=production`, `SECRET_KEY`, `AUTH_COOKIE_SAMESITE=none`, `CORS_ORIGINS`, and persistent `/data/spur.db` volume. |
| **Windows Desktop** | GitHub Releases (`v*.*.*`) | [`release.yml`](.github/workflows/release.yml) builds NSIS `.exe`, WiX `.msi`, portable `.zip`, and signed `latest.json` for in-app updates. |
