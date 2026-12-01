<div align="center">

<img src="frontend/public/spur-logo.svg" alt="Spur Logo" width="76" height="76" />

# Spur

### *Quiet focus for your boldest breakthroughs.*

A unified **Web & Native Desktop (Tauri 2.0 + Rust)** AI brainstorming workspace built to capture raw hunches, challenge blind spots with structured cognitive lenses, and crystallize concepts into **Kanban Idea Boards** and **Spatial Mind Maps** — powered exclusively by **verified `$0` OpenRouter free models**.

<p>
  <a href="#-live-visual-tour"><img src="https://img.shields.io/badge/UI-Matte_Obsidian_%26_Daylight-0f0f12?style=for-the-badge" alt="Matte Obsidian & Daylight Dual Theme" /></a>
  <a href="#%EF%B8%8F-unified-architecture"><img src="https://img.shields.io/badge/Frontend-Vite_8_%C2%B7_React_19-646cff?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8 + React 19" /></a>
  <a href="#%EF%B8%8F-unified-architecture"><img src="https://img.shields.io/badge/Desktop_%26_Core-Tauri_2.0_%C2%B7_Rust_Axum-ea580c?style=for-the-badge&logo=rust&logoColor=white" alt="Tauri 2.0 + Rust" /></a>
  <a href="#-free-only-openrouter-guardrail"><img src="https://img.shields.io/badge/OpenRouter-Strict_%240_Free_Only-16a34a?style=for-the-badge" alt="Strict Free Only" /></a>
  <a href="#-verification--quality-suite"><img src="https://img.shields.io/badge/Tests-90_Python_%C2%B7_39_UI_%C2%B7_3_Rust-a5b4fc?style=for-the-badge" alt="Tests Passing" /></a>
</p>

<p>
  <a href="#-live-visual-tour">Live Tour</a> •
  <a href="#-how-to-use-spur">User Guide</a> •
  <a href="#-interactive-feature-gallery">Gallery</a> •
  <a href="#-cognitive-lenses--templates">Lenses</a> •
  <a href="#%EF%B8%8F-unified-architecture">Architecture</a> •
  <a href="#-quick-start">Quick Start</a> •
  <a href="#-in-app-updates--releases">Updates</a> •
  <a href="#-api-endpoints">API</a>
</p>

</div>

---

## 🎬 Live Visual Tour

> **From raw hunch → cognitive framework deconstruction → structured Kanban Idea Board → spatial Mind Map → offline export**, shared across both your Web browser and native Windows Desktop app.

<div align="center">
  <img src="docs/assets/spur-tour.gif" alt="Spur Interactive Walkthrough — Landing, Auth, Chat Home, Thinking Mode, Templates Modal, Active Chat Studio, Idea Board, Mind Map, and Settings" width="900" />
</div>

---

## 🎨 Matte Obsidian & Daylight Minimal Aesthetic

Spur pairs **Space Grotesk** geometric display headings, **Plus Jakarta Sans** UI prose, and **Geist Mono** technical metadata (all bundled locally via Fontsource for full offline desktop support) with a subtle GPU-composited moving ambient glow behind the chat canvas and composer. Switch anytime between two curated monochrome themes:

| ☀️ Daylight Minimal *(Light)* | 🌑 Matte Obsidian *(Dark)* |
| :---: | :---: |
| <img src="docs/assets/landing-light.png" alt="Spur Light Mode — Daylight Minimal" width="440" /> | <img src="docs/assets/landing-dark.png" alt="Spur Dark Mode — Matte Obsidian" width="440" /> |
| `#ffffff` Daylight · `#0d0d12` Ink · `#f7f7f9` Rail | `#0f0f12` Obsidian · `#f4f4f6` Snow · `#09090b` Rail |

---

## 🧭 How to Use Spur

### 1. First Launch & Setup (Desktop App or Web)

- **Windows Desktop App (`Spur`):**
  1. Run the installer (`Spur_0.1.1_x64-setup.exe`, `.msi`) or extract the portable archive (`Spur_0.1.1_x64_portable.zip`) — no Python or Node.js installation required.
  2. Create a local account on first launch (stored locally in `%APPDATA%\Spur\spur.db`) and optionally enter your free OpenRouter API key from [openrouter.ai/keys](https://openrouter.ai/keys) right inside the **Create your workspace** form.
  3. **Privacy Guarantee:** Your API key stays strictly secret **only on your computer** (`%APPDATA%\Spur\openrouter.key` on Desktop or browser storage on Web) and is never saved to any account database. You can view, rotate, or remove it anytime in **Settings → Model Selection → OpenRouter API Key**.
- **Web Platform:**
  1. Drop an initial thought directly into the Landing composer (`/`) and pick a reasoning mode, or open `/register` / `/login`.
  2. Enter your free OpenRouter API key during account creation (stored strictly in your local browser and passed privately per request via `X-OpenRouter-Api-Key`), and signing in carries your draft prompt straight into `/chat`.

### 2. Brainstorming Studio (`/chat` & `/chat/:sessionId`)

- **Collapsible Sidebar:** Toggle between the full `276px` ChatGPT-style navigation rail (**New Conversation**, **Templates**, inline search / `Ctrl+K`, and **Recents**) and the `56px` compact icon mini-rail using the top sidebar toggle icon.
- **Manage Conversations:** Hover any session in **Recents** and click `...` to **Pin**, **Rename**, **Archive**, or **Delete**. New conversations automatically generate a concise **2–5 word** topic title (ChatGPT/Claude style) after your opening exchange.
- **Switch Thinking Modes:** Click the **Thinking Mode** pill (`Freeform` by default) immediately left of the Send button to switch between **Freeform**, **SCAMPER**, **Six Thinking Hats**, and **Idea Shower** without leaving the composer.
- **Guided Lens Bars:** When using **SCAMPER** (`S` Substitute → `R` Reverse) or **Six Thinking Hats** (`White` → `Blue`), use the interactive strip above the chat stream to jump perspectives or trigger guided step prompts with one click.
- **Rich Output & Idea Extraction:** Assistant replies render full GFM Markdown (comparison tables, headings, nested lists, and syntax-highlighted fenced code blocks with one-click copy). Click **Extract Ideas** below any reply (or enable automatic extraction in Settings) to capture cards straight onto the Idea Board.

### 3. Brainstorming Templates (`Templates` button or Sidebar)

- Open **Templates** from the sidebar or hero composer to filter built-in frameworks by category (`Content`, `Writing`, `Product`, `Marketing`, `Problem-Solving`, `Startup`), optionally pre-fill a session topic, and launch a 3-step guided session.
- Click **+ Create Custom** in the modal header to author and save your own reusable system prompt templates.

### 4. Idea Board (`/ideas/:sessionId`)

- Switch to **Ideas** in the session top bar to inspect extracted or manually added cards in **Kanban Board** (`Raw` → `Refined` → `Actionable` → `Archived`) or **Grid** layout.
- Rate importance (`1–5` stars), edit descriptions/categories/tags, filter by status or search query, and trigger **one-click AI refinements** directly from any card:
  - **Expand:** Fleshes out mechanics, persona, MVP steps, and milestones.
  - **Challenge:** Stress-tests blind spots, adoption risks, and hardest questions.
  - **Combine:** Merges 2+ selected cards into one hybrid concept.
  - **Reframe:** Shifts audience, business model, or metaphor.
- Every refinement appends full analysis to Chat and creates a non-destructive child card (`parent_idea_id`) linked back to its parent.

### 5. Spatial Mind Map (`/mindmap/:sessionId`)

- Switch to **Mind Map** in the session bar to explore your session as an interactive `@xyflow/react` graph.
- Toggle between **Tree** (horizontal hierarchy) and **Radial** (360° layout), click any node to inspect or edit details in the side drawer, follow animated dashed edges tracing parent → child refinements, or click **AI Organize** to let the model cluster uncategorized ideas into clean thematic branches.

### 6. Sidebar-Controlled Settings & Profile (`/settings`)

- Click your **Avatar / Name** at the bottom-left of the sidebar to open the account popover (`Free AI Models`, `Personalization`, `Profile`, `Archived chats`, `Settings`, `Help`, `Log out`), or switch directly via the dedicated **Settings Navigation Sidebar**:
  - **Personalization:** Toggle **Daylight Minimal** / **Matte Obsidian**, **Auto-extract Ideas from Chat**, and **Show Model Badges on Messages**.
  - **Model Selection:** Choose `Auto-Select (Best Free)` or click any model in the **Verified OpenRouter Free Pool** (`Refresh` queries live pricing); in the Desktop App, manage your local **OpenRouter API Key** here.
  - **Profile:** Edit your **Display Name** and upload/crop (`256×256`) or remove a **Profile Picture** (`PNG`, `JPG`, `WebP`, `GIF`) — updated live across the sidebar and account menu.
  - **Archived Chats:** Review archived conversations with live count badge and **Restore** or permanently **Delete** them.
  - **Shortcuts & System:** View active keyboard bindings, verify backend connectivity (`GET /api/health`), and run signed desktop **App Updates** (`Check for Updates → Download & Install → Restart Now`).

### 7. Exporting Artifacts

- Click **Export** in the top-right session workspace bar (on `/chat/:sessionId`, `/ideas/:sessionId`, or `/mindmap/:sessionId`) to preview and download a complete snapshot as **Markdown (`.md`)**, **JSON (`.json`)**, or **PDF (`.pdf`)**.

---

## 📸 Interactive Feature Gallery

Click any section below to inspect live workspace views:

<details open>
<summary><strong>💬 1. Streaming Brainstorm Studio, Toggle Sidebar &amp; Thinking Mode</strong></summary>
<br />
<div align="center">
  <img src="docs/assets/chat-home.png" alt="Spur Chat Home with Collapsible Sidebar and Subtle Ambient Glow" width="860" />
  <br /><br />
  <img src="docs/assets/thinking-mode.png" alt="Spur Thinking Mode Popover Menu" width="860" />
  <br /><br />
  <img src="docs/assets/chat-studio.png" alt="Spur Active Chat Studio with SCAMPER Lens and Rich Markdown" width="860" />
</div>
<br />
</details>

<details>
<summary><strong>📋 2. Guided Brainstorming Templates Modal</strong></summary>
<br />
<div align="center">
  <img src="docs/assets/templates-modal.png" alt="Spur Brainstorming Templates Modal" width="860" />
</div>
<br />
</details>

<details>
<summary><strong>💡 3. Structured Idea Board (Kanban &amp; Refinement Lineage)</strong></summary>
<br />
<div align="center">
  <img src="docs/assets/idea-board.png" alt="Spur Idea Board Kanban View" width="860" />
</div>
<br />
</details>

<details>
<summary><strong>🕸️ 4. Interactive Spatial Mind Map (React Flow)</strong></summary>
<br />
<div align="center">
  <img src="docs/assets/mindmap-canvas.png" alt="Spur Interactive Mind Map" width="860" />
</div>
<br />
</details>

<details>
<summary><strong>⚙️ 5. Sidebar-Controlled Settings, Profile Editor &amp; App Updates</strong></summary>
<br />
<div align="center">
  <img src="docs/assets/settings-workspace.png" alt="Spur Sidebar-Controlled Settings and Profile Editor" width="860" />
  <br /><br />
  <img src="docs/assets/settings-updates.png" alt="Spur Shortcuts, Backend Health, and App Updates Settings" width="860" />
</div>
<br />
</details>

<details>
<summary><strong>🔐 6. Editorial Split-Showcase Auth</strong></summary>
<br />
<div align="center">
  <img src="docs/assets/auth-showcase.png" alt="Spur Split Showcase Register View" width="860" />
</div>
<br />
</details>

---

## 🧠 Cognitive Lenses & Templates

| Lens / Mode | Purpose | How It Works Inside Spur |
| :--- | :--- | :--- |
| 🎯 **Freeform** | Open-ended ideation | Balanced divergent concepts paired with Socratic follow-ups |
| 🧭 **SCAMPER** | 7-step systematic transformation | Interactive `S` (Substitute) · `C` (Combine) · `A` (Adapt) · `M` (Modify) · `P` (Put to Other Use) · `E` (Eliminate) · `R` (Reverse) lens bar |
| 🎩 **Six Thinking Hats** | Multi-perspective evaluation | Switch `White` (Facts) · `Red` (Gut) · `Black` (Risks) · `Yellow` (Upside) · `Green` (Lateral) · `Blue` (Synthesis) with per-hat temperature tuning |
| ⚡ **Idea Shower** | Rapid burst divergence | High-temperature (`1.0`) lateral burst of 8–12 distinct ideas |
| 📋 **7 Built-in Templates** | Guided multi-step sessions | **Product Ideas**, **Content & Blog Ideas**, **Startup Ideas**, **Problem Solving**, **Creative Writing Prompts**, **Marketing Campaigns**, **Feature Brainstorm** + Custom Template Builder |

---

## 🛡️ Free-Only OpenRouter Guardrail

Both the Rust engine (`core-rust`) and Python backend (`backend`) enforce a **hard zero-cost guarantee** before any upstream request is dispatched:

1. **Strict Allowlist:** Only `"auto"`, explicit `:free` model IDs, and `openrouter/free` with `$0 / $0` prompt/completion pricing in OpenRouter's live `/models` catalog are permitted.
2. **Pre-Flight Rejection:** Attempting to use paid models (e.g., `openai/gpt-4o`, `anthropic/claude-*`) is blocked immediately with `HTTP 400`.
3. **Pre-Token Auto-Fallback:** Selecting `auto` cascades across top verified free models (`nvidia/nemotron-3-ultra-550b-a55b:free`, `google/gemma-4-31b-it:free`, `nvidia/nemotron-3.5-super-vl:free`, `google/gemma-4-26b-a4b-it:free`, `nvidia/nemotron-3.5-lightning:free`, and `openrouter/free`) if any free endpoint returns a transient `429` or provider error prior to streaming.

---

## 🏗️ Unified Architecture

Spur uses a **write-once monorepo**: one React UI (`frontend/`) + one shared Rust backend crate (`core-rust/`) powering both the native Windows desktop app (`src-tauri/`) and the standalone web server (`web-server/`), alongside the legacy Python backend (`backend/`) for local compatibility.

```mermaid
flowchart LR
    UI["frontend/ — Vite 8 + React 19 + React Router + Tailwind v4"]
    Flow["React Flow Mind Map + Kanban Board + Settings"]
    Tauri["src-tauri/ — Tauri 2.0 Desktop Shell + Loopback Axum + Signed Updater"]
    Web["web-server/ — Standalone Rust Axum HTTP/SSE Server"]
    Core["core-rust/ (spur-core) — Auth, Prompts, Strict $0 Guardrail, Export, SQLite"]
    DB[("SQLite (AppData spur.db / app.db)")]
    OR["OpenRouter Free Model Pool ($0 Verified)"]

    UI <-->|"REST + SSE (HTTP Loopback / Web)"| Tauri
    UI <-->|"REST + SSE + SPA Serve"| Web
    Flow --> UI
    Tauri --> Core
    Web --> Core
    Core <--> DB
    Core -->|"Only :free / auto"| OR
```

### Repository Layout

```text
chatbot/
├── Cargo.toml                     # Cargo workspace (core-rust, web-server, src-tauri)
├── core-rust/                     # Shared Rust API, SQLite schema/seeder, bcrypt/JWT, $0 OpenRouter SSE, PDF export
│   ├── src/
│   │   ├── routes/                # health, models + desktop key, templates, sessions, chat, ideas + mindmap, export
│   │   ├── ai.rs                  # Strict $0 OpenRouter allowlist, SSE stream parser & auto-titler
│   │   ├── auth.rs                # Cookie + Bearer auth, registration/login, PATCH /api/auth/me (name & avatar)
│   │   ├── db.rs                  # SQLite init, SQLAlchemy UUID parity, avatar_url migration, 7-template seed
│   │   └── prompts.rs             # Base, SCAMPER, Six Hats, Templates, Extraction, Refinement, Mind Map prompts
│   └── tests/parity_tests.rs      # Integration tests (health, $0 guardrail, avatar validation, extraction, mindmap, PDF)
├── src-tauri/                     # Tauri 2.0 desktop shell (embedded loopback server, AppData DB/key, updater plugin)
│   ├── src/lib.rs                 # Spawns spur-core on 127.0.0.1:0 & injects window.__SPUR_API_URL__
│   ├── capabilities/default.json  # Core, updater & process permissions
│   └── tauri.conf.json            # Bundle config, NSIS/MSI updater artifacts & Ed25519 public key
├── web-server/                    # Standalone Rust Axum binary (`spur-web-server`) with optional static SPA serving
├── frontend/                      # Shared Vite 8 + React 19 + React Router + Tailwind v4 SPA (`npm test`: 39 tests)
│   ├── public/                    # Logo SVG & PWA/app icons
│   └── src/                       # App.tsx, main.tsx, globals.css, lib/router.tsx, components/*
├── backend/                       # Optional Python FastAPI + SQLAlchemy + Alembic backend (90 pytest tests)
├── .github/workflows/
│   ├── ci.yml                     # Frontend lint/typecheck/tests/build + Cargo workspace tests
│   └── release.yml                # Tag-triggered signed Windows installer & latest.json publisher
├── docs/assets/                   # Screenshots & animated tour GIF
└── .env.example                   # Root environment configuration template
```

---

## ⚡ Quick Start

### Option A — Run or Build the Windows Desktop App (Recommended)

**Prerequisites:** Node.js 20+, Rust (`rustup`), Visual Studio C++ Build Tools (MSVC + Windows SDK), and WebView2 (pre-installed on Windows 10/11).

```powershell
# Install frontend dependencies once
cd frontend
npm install
cd ..

# Launch live desktop app in development mode (Vite + embedded Rust loopback API)
npm --prefix frontend run tauri dev

# Or build signed Windows installers (.exe NSIS + .msi) into target/release/bundle/
npm --prefix frontend run tauri build
```

> 💡 On desktop, you don't even need a `.env` file — open **Settings → Model Selection → OpenRouter API Key** inside the app to save your free key to AppData.

---

### Option B — Run the Unified Rust Web Server + Vite UI

```powershell
# 1. Configure environment (insert your free OPENROUTER_API_KEY in .env)
Copy-Item .env.example .env

# 2. Build the static Vite UI and run the single-binary Rust server (serves API + UI on port 3001)
cd frontend && npm install && npm run build && cd ..
$env:SPUR_SERVE_FRONTEND = "1"
cargo run -p spur-web-server
```

> ✨ Open **`http://localhost:3001`** — both the frontend SPA and Rust `/api/*` backend run from one process!  
> *(For frontend hot-reload during development, leave `SPUR_SERVE_FRONTEND` unset, run `cargo run -p spur-web-server` on `:3001`, and `npm --prefix frontend run dev` on `:3000`.)*

---

### Option C — Run Legacy Python FastAPI + Vite Dev Servers

```powershell
# Terminal 1 — FastAPI backend (:3001)
cd backend
uv venv .venv
uv pip install --python .venv\Scripts\python.exe -e ".[dev]"
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\python.exe seed.py
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 3001

# Terminal 2 — Vite dev server (:3000)
cd frontend
npm install
npm run dev
```

<details>
<summary><strong>📄 View Sample <code>.env</code> Configuration</strong></summary>

```env
APP_NAME=Spur
APP_ENV=development

BACKEND_PORT=3001
SECRET_KEY=replace-with-a-long-random-32-char-secret
DATABASE_URL=sqlite:///./backend/app.db
CORS_ORIGINS=["http://localhost:3000"]

OPENROUTER_API_KEY=sk-or-v1-...
OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
DEFAULT_MODEL=auto

VITE_API_URL=http://localhost:3001
VITE_APP_NAME=Spur
```

</details>

---

## 🔄 In-App Updates & Releases

Spur Desktop includes signed in-app auto-updates powered by `tauri-plugin-updater`:

1. Ensure your GitHub repository secret **`TAURI_SIGNING_PRIVATE_KEY`** holds the private key matching the public key in [src-tauri/tauri.conf.json](src-tauri/tauri.conf.json) (and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` if your key has a passphrase).
2. Bump `"version"` in both [src-tauri/tauri.conf.json](src-tauri/tauri.conf.json) and [src-tauri/Cargo.toml](src-tauri/Cargo.toml) (for example, `0.1.0` → `0.1.1`).
3. Commit and push a matching release tag:
   ```powershell
   git tag v0.1.1
   git push origin main
   git push origin v0.1.1
   ```
4. GitHub Actions ([release.yml](.github/workflows/release.yml)) automatically builds, signs, and publishes the `.msi`, NSIS `.exe` installer, portable `.zip`, and `latest.json` manifest to GitHub Releases. Users click **Settings → Shortcuts & System → Check for Updates → Download & Install** inside Spur to upgrade and relaunch seamlessly.

---

## 🔌 API Endpoints

<details>
<summary><strong>Click to expand all REST &amp; SSE routes (shared identically across Rust &amp; FastAPI)</strong></summary>

| Domain | Endpoints | Description |
| :--- | :--- | :--- |
| **Health** | `GET /health`, `GET /api/health` | App identity (`Spur`), environment & SQLite connectivity check |
| **Auth & Profile** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET/PATCH /api/auth/me` | Bcrypt auth, `httpOnly` cookie / Bearer JWT sessions, display name & validated image avatar updates |
| **Models & Key** | `GET /api/models`, `GET /api/models/status`, `GET/PUT /api/settings/openrouter-key` | Verified `$0` OpenRouter free catalog, API readiness & local desktop key storage *(Rust core)* |
| **Sessions** | `GET/POST /api/sessions`, `GET/PATCH/DELETE /api/sessions/{id}` | Create, pin, rename, archive, delete, search, and switch brainstorming workspaces |
| **Chat & AI** | `GET /api/sessions/{id}/messages`, `POST /api/chat/stream`, `POST /api/chat/refine` | Message history, SSE streaming with auto-fallback & auto-titling, and idea refinement |
| **Ideas & Mind Map** | `GET/POST /api/sessions/{id}/ideas`, `POST .../ideas/extract`, `PATCH/DELETE /api/ideas/{id}`, `GET .../mindmap`, `POST .../mindmap/ai` | CRUD, AI/heuristic extraction, graph JSON, and AI thematic clustering |
| **Templates** | `GET/POST /api/templates`, `DELETE /api/templates/{id}` | 7 seeded built-in templates & user-authored custom templates |
| **Export** | `GET /api/export/{id}/markdown`, `GET /api/export/{id}/json`, `GET /api/export/{id}/pdf` | Download sanitized Markdown, JSON, and PDF reports |

</details>

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl + K` / `Cmd + K` | Open **Quick Jump Command Palette** *(switch conversations, views, or start lenses)* |
| `Enter` | Send prompt in Chat *(or launch quick draft from Landing page)* |
| `Shift + Enter` | Insert newline inside prompt composer |
| `Escape` | Close active modal, dropdown, palette, or search |

---

## ✅ Verification & Quality Suite

Run the full quality gate across Frontend, Rust Workspace, and optional Python Backend:

```powershell
# Frontend (TypeScript strict check, ESLint, 39 Vitest tests, Vite production bundle)
cd frontend
npm run typecheck
npm run lint
npm test
npm run build

# Rust Workspace (spur-core parity tests, spur-web-server, src-tauri desktop shell)
cd ..
cargo test --workspace
cargo check --workspace

# Optional Python Backend (Ruff lint, Alembic schema check, 90 Pytest tests)
cd backend
.\.venv\Scripts\ruff.exe check .
.\.venv\Scripts\alembic.exe check
.\.venv\Scripts\python.exe -m pytest -v
```

---

<div align="center">

Built with **Matte Obsidian** editorial clarity · Powered by **Rust + Vite + Tauri 2.0** · Verified **Free-Only OpenRouter**

</div>
