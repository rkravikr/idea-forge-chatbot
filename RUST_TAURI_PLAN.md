# Spur — Unified Web & Rust Desktop (Tauri 2.0) Migration Plan

> **Goal:** Maintain **one shared codebase** in this repository (`e:\Projects\chatbot`) that powers **both** the hosted Web platform and an installable **Rust/Tauri Desktop Application**—with an **in-app self-updater** that downloads, verifies, and installs the latest release package directly inside the desktop app whenever you ship new features.

---

## 1. Target Monorepo Architecture ("Write Once, Ship Both")

```text
chatbot/
├── frontend/                  # ONE shared React UI (Matte Obsidian & Daylight Minimal, Mind Map, Kanban, Settings)
├── core-rust/                 # ONE shared Rust domain crate (OpenRouter $0 guardrail, SSE, prompts, SQLite, export)
├── web-server/                # Standalone Rust (Axum) HTTP/SSE binary for hosted website deployment
├── src-tauri/                 # Tauri 2.0 desktop shell (embeds core-rust + static frontend + signed updater)
├── .github/workflows/         # CI checks + automated Release builder (publishes signed .exe/.msi + latest.json)
├── backend/                   # Legacy FastAPI backend (kept alive only until core-rust reaches 100% parity)
└── RUST_TAURI_PLAN.md         # This blueprint
```

### Why This Layout Eliminates Double Work
1. **Single UI (`frontend/`):** Every UI update (themes, Markdown/highlight renderer, Thinking Mode popover, Templates modal, Settings sidebar, Idea Board, React Flow Mind Map) ships to both Web and Desktop automatically.
2. **Single Backend Logic (`core-rust/`):** By embedding **Axum + `sqlx` (SQLite)** inside `src-tauri/` on a local loopback port (`127.0.0.1:<ephemeral-port>`) *and* running the exact same crate inside `web-server/` for web hosting, every new backend route, AI prompt improvement, or DB column (`avatar_url`, auto-titling, refinement) is written **once** in Rust.
3. **In-App Auto-Updater (`tauri-plugin-updater`):** Whenever you tag a release on GitHub (`v0.2.0`), GitHub Actions compiles and signs the installer and publishes a `latest.json` manifest to GitHub Releases. Users click **Settings → Updates → Check for Updates → Download & Install** inside Spur to upgrade without visiting a browser.

---

## 2. New Tools, Platforms & Keys Required (Beyond Current Repo)

You do **not** need paid update servers, paid Mac hardware for cross-OS CI, or paid certificates to start building and releasing. Here is the complete checklist:

### A. Local Development Tools (Free)
| Tool / Requirement | Why Needed | How to Install / Notes |
| :--- | :--- | :--- |
| **Rust Toolchain (`rustup`, `rustc`, `cargo`)** | Compiles `core-rust`, `web-server`, and `src-tauri` | Install via [rustup.rs](https://rustup.rs/) (`x86_64-pc-windows-msvc` default target) |
| **Visual Studio C++ Build Tools** | Required MSVC linker & Windows SDK for Rust on Windows | Install **Desktop development with C++** workload (MSVC v143 + Windows 10/11 SDK) |
| **Microsoft Edge WebView2** | Renders the React UI inside Tauri (~5–15 MB app size) | Pre-installed on Windows 10/11 |
| **Tauri 2.0 CLI (`@tauri-apps/cli`)** | `npx tauri dev`, `npx tauri build`, `npx tauri signer` | Installed as a devDependency in root or `frontend/` (`npm i -D @tauri-apps/cli@^2`) |
| **Tauri Plugins** | In-app updates & restart + optional encrypted local key store | `tauri-plugin-updater`, `tauri-plugin-process`, optional `tauri-plugin-store` |

### B. Platforms & Hosting
| Platform | Purpose | Cost / Notes |
| :--- | :--- | :--- |
| **GitHub Actions + GitHub Releases** *(already on GitHub)* | Builds signed `.msi` / `.exe` packages automatically on tag push and serves `latest.json` for in-app updates | **Free** for public repos (`tauri-apps/tauri-action`); no dedicated update server or S3 needed |
| **OpenRouter** *(already configured)* | Free `$0` AI inference | Existing `OPENROUTER_API_KEY`; see desktop security rule below |
| **Web Hosting (only when deploying public website)** | Hosts `web-server` + `frontend/` static build | Any container/VPS host (Fly.io, Railway, Render, Hetzner/AWS) + Cloudflare/Vercel/Axum static serving |

### C. API Keys, Cryptographic Signing Keys & Certificates
| Key / Secret | Required? | Cost | Purpose & Storage |
| :--- | :--- | :--- | :--- |
| **`OPENROUTER_API_KEY`** | **Required** *(already have)* | `$0` (free tier) | **Important:** Never bake your personal `.env` key into a distributed `.exe`. Desktop users enter/save their own free OpenRouter key in **Settings** (stored locally in AppData). Your hosted web backend keeps using server `.env`. |
| **Tauri Updater Keypair (`TAURI_SIGNING_PRIVATE_KEY` + public key)** | **Required for in-app updates** | **Free** | Generated locally once via `npx tauri signer generate -w ~/.tauri/spur.key`. Public key goes in `tauri.conf.json`; private key + password go into **GitHub Repository Secrets** so CI signs every release. Prevents forged updates. |
| **GitHub Actions `GITHUB_TOKEN`** | Automatic | **Free** | Built into GitHub Actions (set `permissions: contents: write`) so CI creates Releases and uploads `latest.json`. |
| **Windows Authenticode Code-Signing Cert** | **Optional** *(only for wide public release)* | Paid (e.g., Azure Trusted Signing / DigiCert) | Without it, Windows shows *"Windows protected your PC"* SmartScreen on first run for strangers (you/testers click *More info → Run anyway*). **Not needed** for development, internal testing, or signed Tauri in-app updates once installed. |

---

## 3. Step-by-Step Implementation Phases

### Phase 0 — Freeze Safe Web Baseline & Install Rust Tooling
1. Create a clean Git tag on the current verified Next.js + FastAPI commit:
   ```powershell
   git tag v1-web-baseline
   git push origin v1-web-baseline
   ```
2. Install Visual Studio Build Tools (C++), `rustup`, and verify `rustc --version` + `cargo --version`.

---

### Phase 1 — Make `frontend/` Static-Bundle Ready (Works on Web & Tauri)
Right now `frontend/` uses Next.js App Router dynamic folders (`/chat/[sessionId]`, `/ideas/[sessionId]`, `/mindmap/[sessionId]`) without static export. Both Next.js static export (`output: "export"`) and **Vite + React Router** work; **Vite + React Router** is recommended long-term for faster `tauri dev` reloads and cleaner static assets.

- [ ] Replace dynamic `[sessionId]` path segments with query parameters (`/chat?id=...`, `/ideas?id=...`, `/mindmap?id=...`) or React Router dynamic SPA routes (`/chat/:sessionId`).
- [ ] Make API base URL resolution runtime-aware in [frontend/src/lib/api.ts](file:///e:/Projects/chatbot/frontend/src/lib/api.ts) (`window.__SPUR_API_URL__` injected by Tauri loopback port on desktop, fallback to `NEXT_PUBLIC_API_URL` / `VITE_API_URL` on web).
- [ ] Add desktop auth adaptation: since WebView `tauri://localhost` cross-origin `httpOnly` cookies behave inconsistently across OS WebViews, support Bearer token / local desktop auto-profile mode alongside web `httpOnly` JWT cookies.
- [ ] Keep all existing 38 Vitest tests passing.

---

### Phase 2 — Initialize Tauri 2.0 & Signed In-App Updater (`src-tauri/`)
- [ ] Run `npx tauri init` at repo root pointing `frontendDist` at `frontend/dist` (or `frontend/out`) and `devUrl` at `http://localhost:3000`.
- [ ] Add `tauri-plugin-updater` and `tauri-plugin-process` to `src-tauri/Cargo.toml` and `frontend/package.json` (`@tauri-apps/plugin-updater`, `@tauri-apps/plugin-process`).
- [ ] Generate updater keypair via `npx tauri signer generate` and add the public key + GitHub Releases endpoint in `src-tauri/tauri.conf.json`:
  ```json
  "plugins": {
    "updater": {
      "pubkey": "<YOUR_PUBLIC_KEY>",
      "endpoints": [
        "https://github.com/rkravikr/idea-forge-chatbot/releases/latest/download/latest.json"
      ]
    }
  }
  ```
- [ ] Add an **App Updates** card inside `Settings → Shortcuts & System` (or dedicated `Updates` section in `SettingsSidebarNav`):
  - Shows current app version (`getVersion()`).
  - **Check for Updates** button → calls `check()`.
  - Displays new version + release notes + **Download & Install** button with live progress bar (`downloadAndInstall`) + **Restart Now** (`relaunch()`).

---

### Phase 3 — Build `core-rust/` Workspace Crate (Backend Parity)
Create a Cargo workspace at repo root (`Cargo.toml` with members `core-rust`, `web-server`, `src-tauri`). Port modules incrementally while keeping existing Pydantic/OpenAPI schemas identical so `frontend/` stays unchanged:

- [ ] **Database & Migrations (`sqlx` SQLite):** Replicate existing tables cleanly (`users` with `avatar_url`, `brainstorm_sessions`, `messages`, `ideas` with `parent_idea_id`, `templates`), pointing desktop DB to OS AppData (`%APPDATA%/Spur/spur.db`).
- [ ] **Prompts Layer:** Embed exact system prompts from `backend/app/prompts/` (`base.py`, `scamper.py`, `sixhats.py`, `templates.py`, `extraction.py`, `refinement.py`, `mindmap.py`) using `include_str!` or Rust modules.
- [ ] **Free-Only OpenRouter Guardrail & SSE Streaming (`reqwest` + `eventsource-stream`):**
  - Port strict `$0` allowlist verification (`auto`, `:free`, `openrouter/free`, live `/models` price check = `"0"`).
  - Stream SSE chunks seamlessly with pre-token auto-fallback + automatic session title generation on first turn.
  - Allow desktop users to enter/update their `OPENROUTER_API_KEY` right in **Settings → Model Selection / System**.
- [ ] **Routers & Services (`axum`):**
  - `/api/health`, `/api/auth/*` (including `PATCH /api/auth/me` name & `avatar_url`), `/api/sessions/*`, `/api/chat/stream`, `/api/chat/refine`, `/api/ideas/*`, `/api/templates/*`, `/api/models/*`.
  - **Export (`/api/export/*`):** Markdown & JSON serialize directly via Rust; replace Python `fpdf2` PDF export with `printpdf` / `typst` crate or native WebView print-to-PDF.
- [ ] **Tests (`cargo test`):** Mirror core boundary tests (especially strict `$0` model blocking, auth validation, cascade deletes, refinement lineage).

---

### Phase 4 — Embed Axum in Desktop & Standalone `web-server/`
- [ ] Inside `src-tauri/src/lib.rs`, spawn the Axum router from `core-rust` on `127.0.0.1:0` (ephemeral free port) on app startup and inject that port cleanly into the WebView frontend.
- [ ] Create `web-server/src/main.rs` mounting the exact same `core-rust` Axum router + serving `frontend/` (or behind reverse proxy/Vercel).
- [ ] Verify desktop app launches as a standalone single `.exe` with **zero Python or Node runtime required** on the user's machine.

---

### Phase 5 — Automated CI/CD Release & Auto-Update Testing
- [ ] Add `.github/workflows/release.yml` triggered on version tags (`v*.*.*`):
  - Runs `npm test` + `cargo test`.
  - Builds Windows bundle via `tauri-apps/tauri-action` with `TAURI_SIGNING_PRIVATE_KEY` & `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` secrets.
  - Automatically generates signed `.nsis.zip` / `.msi.zip` + `latest.json` on GitHub Releases.
  - Triggers your Web deployment step in the same workflow.
- [ ] End-to-end updater test: install `v0.1.0` locally → publish `v0.1.1` draft/release → click **Check for Updates** in Settings → verify live download, signature verification, install, and automatic relaunch on `v0.1.1`.

---

### Phase 6 — Parity Cutover
- [ ] Once `core-rust` passes all endpoint parity checks against [README.md](file:///e:/Projects/chatbot/README.md) routes and hosted Web runs on `web-server`, archive or remove legacy Python `backend/` so **100% of future development lives in one React UI + one Rust core**.
