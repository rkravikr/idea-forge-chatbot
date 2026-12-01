<div align="center">

<img src="frontend/public/spur-logo.svg" alt="Spur Logo" width="76" height="76" />

# Spur

### *Quiet focus for your boldest breakthroughs.*

A clean, distraction-free AI brainstorming workspace built to capture raw hunches, challenge blind spots with structured cognitive lenses, and crystallize concepts into **Kanban Idea Boards** and **Spatial Mind Maps** — powered exclusively by **verified `$0` OpenRouter free models**.

<p>
  <a href="#-live-visual-tour"><img src="https://img.shields.io/badge/UI-Matte_Obsidian_%26_Daylight-0f0f12?style=for-the-badge" alt="Matte Obsidian & Daylight Dual Theme" /></a>
  <a href="#%EF%B8%8F-tech-stack--architecture"><img src="https://img.shields.io/badge/Next.js-16_App_Router-151312?style=for-the-badge&logo=nextdotjs&logoColor=f4f4f6" alt="Next.js 16" /></a>
  <a href="#%EF%B8%8F-tech-stack--architecture"><img src="https://img.shields.io/badge/FastAPI-Python_3.12-0f766e?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" /></a>
  <a href="#-free-only-openrouter-guardrail"><img src="https://img.shields.io/badge/OpenRouter-Strict_%240_Free_Only-16a34a?style=for-the-badge" alt="Strict Free Only" /></a>
  <a href="#-verification--quality-suite"><img src="https://img.shields.io/badge/Tests-89_Backend_%C2%B7_38_Frontend-a5b4fc?style=for-the-badge" alt="Tests Passing" /></a>
</p>

<p>
  <a href="#-live-visual-tour">Live Tour</a> •
  <a href="#-matte-obsidian--daylight-minimal-aesthetic">Themes</a> •
  <a href="#-cognitive-lenses--features">Features</a> •
  <a href="#%EF%B8%8F-tech-stack--architecture">Architecture</a> •
  <a href="#-quick-start">Quick Start</a> •
  <a href="#-api-endpoints">API</a> •
  <a href="#%EF%B8%8F-keyboard-shortcuts">Shortcuts</a>
</p>

</div>

---

## 🎬 Live Visual Tour

> **From raw hunch → Socratic deconstruction → prioritized Kanban board → interactive Mind Map** in one cohesive studio.

<div align="center">
  <img src="docs/assets/spur-tour.gif" alt="Spur Interactive Walkthrough — Landing, Auth, Chat Home, Brainstorming Templates, Chat Studio, Idea Board, Mind Map, and Settings" width="900" />
</div>

---

## 🎨 Matte Obsidian & Daylight Minimal Aesthetic

Spur rejects noisy SaaS dashboards in favor of flagship editorial restraint: **Space Grotesk** geometric display headings paired with **Plus Jakarta Sans** UI prose, subtle moving ambient glow behind the chat canvas and composer, rich GFM Markdown formatting (styled tables & syntax-highlighted code blocks with one-click copy), and instant switching between two curated monochrome palettes:

| ☀️ Daylight Minimal *(Light)* | 🌑 Matte Obsidian *(Dark)* |
| :---: | :---: |
| <img src="docs/assets/landing-light.png" alt="Spur Light Mode — Daylight Minimal" width="440" /> | <img src="docs/assets/landing-dark.png" alt="Spur Dark Mode — Matte Obsidian" width="440" /> |
| `#ffffff` Daylight · `#0d0d12` Ink · `#f7f7f9` Rail | `#0f0f12` Obsidian · `#f4f4f6` Snow · `#09090b` Rail |

---

## 📸 Interactive Feature Gallery

Click any panel below to inspect live views of Spur's workspace:

<details open>
<summary><strong>💬 1. Streaming Brainstorm Studio, Toggle Sidebar &amp; Ambient Canvas</strong></summary>
<br />
<ul>
  <li><strong>Collapsible ChatGPT-Style Sidebar:</strong> Smoothly toggles between a <code>276px</code> navigation rail (bold centered <strong>Spur</strong> branding, <strong>New Conversation</strong>, <strong>Templates</strong>, sidebar search / <code>Ctrl+K</code>, and <strong>Recents</strong> with Pin, Rename, Archive, and Delete) and a <code>56px</code> icon mini-rail.</li>
  <li><strong>Automatic Topic Titling:</strong> Conversations automatically generate concise titles from your opening prompt, paired with real-time SSE streaming and automatic free-model fallback.</li>
  <li><strong>Minimal Canvas &amp; Subtle Ambient Glow:</strong> Slow-drifting GPU-composited glow behind the chat area and composer, paired with a compact <strong>Thinking Mode</strong> popover tucked left of Send and rich <strong>GFM Markdown</strong> rendering (comparison tables, headings, and syntax-highlighted code blocks with copy button).</li>
  <li><strong>Inline AI Extraction:</strong> Auto-extract after replies or click <strong>Extract Ideas</strong> beneath any assistant message to populate the session Idea Board.</li>
</ul>
<div align="center">
  <img src="docs/assets/chat-home.png" alt="Spur Chat Home with Collapsible Sidebar and Subtle Composer Glow" width="860" />
  <br /><br />
  <img src="docs/assets/chat-studio.png" alt="Spur Active Chat Studio with SCAMPER Lens and Rich Formatting" width="860" />
</div>
<br />
</details>

<details>
<summary><strong>📋 2. Guided Brainstorming Templates &amp; Custom Builder</strong></summary>
<br />
<ul>
  <li><strong>Structured 2-Column Browser:</strong> Filter across categories (<code>Content</code>, <code>Writing</code>, <code>Product</code>, <code>Marketing</code>, <code>Problem-Solving</code>, <code>Startup</code>), set an optional session topic, or launch any of the 7 seeded multi-step frameworks in one click.</li>
  <li><strong>Custom Templates:</strong> Author and persist reusable custom system prompts and step workflows for repeat ideation sessions.</li>
</ul>
<div align="center">
  <img src="docs/assets/templates-modal.png" alt="Spur Brainstorming Templates Modal" width="860" />
</div>
<br />
</details>

<details>
<summary><strong>💡 3. Structured Idea Board &amp; Non-Destructive Refinement Lineage</strong></summary>
<br />
<ul>
  <li><strong>Kanban &amp; Grid Views:</strong> Track concepts across <code>Raw</code> → <code>Refined</code> → <code>Actionable</code> → <code>Archived</code> with instant status transitions, 1–5 priority stars, category filters, and search.</li>
  <li><strong>One-Click AI Refinement:</strong> Trigger <strong>Expand</strong>, <strong>Challenge</strong>, <strong>Combine</strong>, or <strong>Reframe</strong> directly from any card — creating linked child cards (<code>parent_idea_id</code>) while preserving parent history and appending structured analysis back to Chat.</li>
</ul>
<div align="center">
  <img src="docs/assets/idea-board.png" alt="Spur Idea Board Kanban View" width="860" />
</div>
<br />
</details>

<details>
<summary><strong>🕸️ 4. Interactive Spatial Mind Map (React Flow)</strong></summary>
<br />
<ul>
  <li><strong>Dual Auto-Layouts:</strong> Switch seamlessly between horizontal <strong>Tree</strong> and 360° <strong>Radial</strong> views powered by <code>@xyflow/react</code>, complete with MiniMap, zoom controls, and an inspect/edit drawer.</li>
  <li><strong>Animated Lineage &amp; AI Clustering:</strong> Visualize parent-to-child refinement branches as animated dashed edges, or click <strong>AI Organize</strong> to group uncategorized concepts into thematic branches automatically.</li>
</ul>
<div align="center">
  <img src="docs/assets/mindmap-canvas.png" alt="Spur Interactive Mind Map" width="860" />
</div>
<br />
</details>

<details>
<summary><strong>⚙️ 5. Sidebar-Controlled Settings, Profile Editing &amp; Archived Chats</strong></summary>
<br />
<ul>
  <li><strong>Dedicated Settings Navigation Sidebar:</strong> Opening <code>/settings</code> (or clicking any option in the unified profile popover) switches the left rail into Settings sections: <strong>Personalization</strong>, <strong>Model Selection</strong>, <strong>Profile</strong>, <strong>Archived Chats</strong>, <strong>Shortcuts &amp; System</strong>, <strong>Back to workspace</strong>, and <strong>Log out</strong>.</li>
  <li><strong>Profile Picture &amp; Display Name Editing:</strong> Upload any PNG, JPEG, WebP, or GIF image (auto-cropped and resized to a crisp <code>256×256</code> square) or edit your display name via <code>PATCH /api/auth/me</code>, synced live across the sidebar and account menu.</li>
  <li><strong>Archived Chats &amp; Preferences:</strong> Restore or permanently delete archived sessions, switch Light/Dark themes, pick your verified <code>$0</code> OpenRouter default model, and toggle auto-extraction or model badges.</li>
</ul>
<div align="center">
  <img src="docs/assets/settings-workspace.png" alt="Spur Sidebar-Controlled Settings and Profile Editor" width="860" />
</div>
<br />
</details>

<details>
<summary><strong>🔐 6. Editorial Split-Showcase Auth &amp; Multi-Format Export</strong></summary>
<br />
<ul>
  <li><strong>Query-Param Flow Handoff:</strong> Drop a thought right on the landing composer (<code>/</code>) — signing up or logging in carries your prompt &amp; thinking lens seamlessly into <code>/chat</code>.</li>
  <li><strong>Export Anywhere:</strong> Preview and download full session artifacts as <strong>Markdown (<code>.md</code>)</strong>, <strong>JSON (<code>.json</code>)</strong>, or vector <strong>PDF (<code>.pdf</code> via <code>fpdf2</code>)</strong>.</li>
</ul>
<div align="center">
  <img src="docs/assets/auth-showcase.png" alt="Spur Split Showcase Register View" width="860" />
</div>
<br />
</details>

---

## 🧠 Cognitive Lenses & Features

Spur injects layered system prompts tailored to the reasoning mode you choose:

| Lens / Mode | Purpose | How It Works Inside Spur |
| :--- | :--- | :--- |
| 🎯 **Freeform** | Open-ended ideation | Balanced divergent concepts paired with Socratic follow-ups |
| 🧭 **SCAMPER** | 7-step systematic transformation | Interactive `S` (Substitute) · `C` (Combine) · `A` (Adapt) · `M` (Modify) · `P` (Put to Other Use) · `E` (Eliminate) · `R` (Reverse) lens bar |
| 🎩 **Six Thinking Hats** | Multi-perspective evaluation | Switch `White` (Facts) · `Red` (Gut) · `Black` (Risks) · `Yellow` (Upside) · `Green` (Lateral) · `Blue` (Synthesis) with per-hat temperature tuning |
| ⚡ **Idea Shower** | Rapid burst divergence | High-temperature (`1.0`) lateral idea generation when feeling stuck |
| 📋 **7 Built-in Templates** | Guided multi-step sessions | **Product Ideas**, **Content & Blog Ideas**, **Startup Ideas**, **Problem Solving**, **Creative Writing Prompts**, **Marketing Campaigns**, **Feature Brainstorm** + Custom Template Builder |

---

## 🛡️ Free-Only OpenRouter Guardrail

Spur enforces a **hard zero-cost guarantee** on the backend before any upstream API request leaves your machine:

1. **Strict Model Allowlist:** Only `"auto"`, explicit `:free` variants, and `openrouter/free` with verified `$0 / $0` prompt/completion pricing in the live OpenRouter catalog are permitted.
2. **Pre-Flight Blocking:** Attempting to request paid models (e.g., `openai/gpt-4o`, `anthropic/claude-*`, or non-free variants) is rejected immediately with `HTTP 400`.
3. **Smart Auto-Fallback:** Choosing `auto` cascades across top curated free models (such as `nvidia/nemotron-3-ultra-550b-a55b:free`, `google/gemma-4-31b-it:free`, `nvidia/nemotron-3.5-super-vl:free`, `google/gemma-4-26b-a4b-it:free`, `nvidia/nemotron-3.5-lightning:free`, and `openrouter/free`) if any free endpoint returns a transient `429` or provider error prior to token streaming.

---

## 🏗️ Tech Stack & Architecture

```mermaid
flowchart LR
    UI["Next.js 16 App Router (Tailwind v4 + shadcn/ui)"]
    Flow["React Flow Spatial Mind Map + Kanban Board"]
    API["FastAPI Backend (JWT httpOnly Auth + SSE Stream)"]
    Guard["Free-Only OpenRouter Guardrail ($0 Verified)"]
    Prompt["Layered Prompt Composer (SCAMPER / 6 Hats / Templates)"]
    DB["SQLite + SQLAlchemy + Alembic"]
    OR["OpenRouter Free Model Pool"]

    UI <-->|"REST + SSE + Credentials"| API
    Flow <-->|"Graph + Lineage Sync"| API
    API --> Prompt
    API --> Guard
    Guard -->|"Only :free / auto"| OR
    API <--> DB
```

### Repository Layout

```text
chatbot/
├── backend/                     # FastAPI API, SQLAlchemy models, Alembic migrations, pytest (89 tests)
│   ├── app/
│   │   ├── prompts/             # Layered prompts: base, scamper, sixhats, templates, extraction, refinement, mindmap
│   │   ├── routers/             # auth (register/login/logout/me + profile PATCH), chat, sessions, ideas, templates, models, export, health
│   │   ├── services/            # ai_service (free guardrail & auto-titling), brainstorm, export (MD/JSON/PDF), mindmap
│   │   └── models/              # User (with avatar_url), BrainstormSession, Message, Idea, Template
│   ├── seed.py                  # Idempotent built-in 7-template seeder
│   └── pyproject.toml           # Python 3.11+ dependencies & Ruff / Pytest config
├── frontend/                    # Next.js 16 (Turbopack), React 19, Tailwind v4, Vitest (38 tests)
│   ├── public/spur-logo.svg     # Standalone brand vector mark
│   └── src/
│       ├── app/                 # App Router pages (/, /login, /register, /chat, /ideas, /mindmap, /settings) + custom favicons
│       └── components/          # brand/SpurMark, landing, auth, chat (MarkdownContent), frameworks, ideas, mindmap, settings (SettingsSidebarNav), sidebar, templates, theme, layout (UserMenu)
├── docs/assets/                 # Screenshots & animated tour GIF for documentation
├── .env.example                 # Root environment configuration template
├── PLAN.md                      # 12-phase engineering architecture blueprint
└── PROGRESS_LOG.md              # Full implementation & verification history
```

---

## ⚡ Quick Start

### Prerequisites
- **Python 3.11+** (`uv` or `venv`)
- **Node.js 20+** (`npm`)
- A **free OpenRouter API key** from [openrouter.ai/keys](https://openrouter.ai/keys)

### 1. Configure Environment Variables

Copy `.env.example` to `.env` at the repository root and insert your free OpenRouter key:

```powershell
# Windows PowerShell
Copy-Item .env.example .env
Copy-Item frontend/.env.example frontend/.env.local
```

<details>
<summary><strong>📄 View Minimal <code>.env</code> Configuration</strong></summary>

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

NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_APP_NAME=Spur
```

</details>

### 2. Start the Backend (FastAPI + SQLite)

```powershell
cd backend
uv venv .venv
uv pip install --python .venv\Scripts\python.exe -e ".[dev]"
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\python.exe seed.py
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 3001
```

> 🔗 Backend API runs at **`http://localhost:3001`** · Interactive Swagger Docs at **`http://localhost:3001/docs`**

### 3. Start the Frontend (Next.js 16)

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

> ✨ Open **`http://localhost:3000`** in your browser!

*(On macOS/Linux, swap `.venv\Scripts\...` with `.venv/bin/...`.)*

---

## 🔌 API Endpoints

<details>
<summary><strong>Click to expand all 25+ FastAPI routes</strong></summary>

| Domain | Endpoints | Description |
| :--- | :--- | :--- |
| **Health** | `GET /health`, `GET /api/health` | App identity (`Spur`), environment & SQLite connectivity check |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET/PATCH /api/auth/me` | Bcrypt auth, `httpOnly` JWT cookie sessions, and display name / avatar updates |
| **Models** | `GET /api/models`, `GET /api/models/status` | Live verified `$0` OpenRouter free models catalog & API key readiness |
| **Sessions** | `GET/POST /api/sessions`, `GET/PATCH/DELETE /api/sessions/{id}` | Create, pin, rename, archive, delete, search, and switch brainstorming workspaces |
| **Chat & AI** | `GET /api/sessions/{id}/messages`, `POST /api/chat/stream`, `POST /api/chat/refine` | History retrieval, SSE streaming with auto-fallback, and idea refinement |
| **Ideas & Mind Map** | `GET/POST /api/sessions/{id}/ideas`, `POST .../ideas/extract`, `PATCH/DELETE /api/ideas/{id}`, `GET /api/sessions/{id}/mindmap`, `POST .../mindmap/ai` | CRUD, AI/heuristic extraction, graph JSON, and AI thematic clustering |
| **Templates** | `GET/POST /api/templates`, `DELETE /api/templates/{id}` | Seeded built-in templates & user-authored custom templates |
| **Export** | `GET /api/export/{id}/markdown`, `GET /api/export/{id}/json`, `GET /api/export/{id}/pdf` | Download sanitized Markdown, JSON, and vector PDF reports |

</details>

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl + K` / `Cmd + K` | Open **Quick Jump Command Palette** *(switch sessions, views, or start lenses)* |
| `Enter` | Send brainstorm prompt in Chat *(or launch quick preview from Landing composer)* |
| `Shift + Enter` | Insert newline inside prompt composer |
| `Escape` | Close active modal / palette / drawer |

---

## ✅ Verification & Quality Suite

Run the full quality gate across both workspaces:

```powershell
# Backend (Ruff lint, Alembic schema sync check, 89 Pytest tests)
cd backend
.\.venv\Scripts\ruff.exe check .
.\.venv\Scripts\alembic.exe check
.\.venv\Scripts\python.exe -m pytest -v

# Frontend (TypeScript strict check, ESLint, 38 Vitest tests, Next.js build)
cd frontend
npm run typecheck
npm run lint
npm test
npm run build
```

---

<div align="center">

Built with **Matte Obsidian** editorial clarity · Verified **Free-Only OpenRouter**

</div>
