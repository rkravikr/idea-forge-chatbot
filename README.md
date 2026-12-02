<div align="center">

<img src="frontend/public/spur-logo.svg" alt="Spur Logo" width="72" height="72" />

# Spur

### *Quiet focus for your boldest breakthroughs.*

A unified **Web & Native Desktop (Tauri 2.0 + Rust)** AI brainstorming workspace built to capture raw hunches, pressure-test them with cognitive lenses, and turn conversations into **Kanban Idea Boards** and **Spatial Mind Maps** — powered exclusively by **verified `$0` OpenRouter free models**.

<p>
  <a href="https://idea-forge-chatbot.vercel.app"><img src="https://img.shields.io/badge/Live_Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Web App" /></a>
  <a href="https://www.youtube.com/watch?v=MGuXyDLHOOk"><img src="https://img.shields.io/badge/Watch_Demo-YouTube-FF0000?style=for-the-badge&logo=youtube&logoColor=white" alt="Watch Demo on YouTube" /></a>
  <a href="https://github.com/rkravikr/idea-forge-chatbot/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/rkravikr/idea-forge-chatbot/ci.yml?branch=main&style=for-the-badge&label=CI" alt="CI Status" /></a>
  <a href="https://github.com/rkravikr/idea-forge-chatbot/releases"><img src="https://img.shields.io/github/v/release/rkravikr/idea-forge-chatbot?style=for-the-badge&label=Release" alt="Latest Release" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue?style=for-the-badge" alt="MIT License" /></a>
  <a href="ARCHITECTURE.md"><img src="https://img.shields.io/badge/OpenRouter-Strict_%240_Free_Only-16a34a?style=for-the-badge" alt="Strict $0 Free Only" /></a>
</p>

<p>
  <a href="https://idea-forge-chatbot.vercel.app">Live Web App</a> •
  <a href="https://www.youtube.com/watch?v=MGuXyDLHOOk">YouTube Demo</a> •
  <a href="#why-spur-vs-standard-chat">Why Spur</a> •
  <a href="#quick-start">Quick Start</a> •
  <a href="#deploying-web-vercel--docker">Deploy</a> •
  <a href="docs/USER_GUIDE.md">User Guide</a> •
  <a href="docs/API_REFERENCE.md">API Reference</a> •
  <a href="ARCHITECTURE.md">Architecture</a>
</p>

</div>

---

<div align="center">
  <a href="https://www.youtube.com/watch?v=MGuXyDLHOOk">
    <img src="docs/assets/youtube-thumbnail.png" alt="Watch the Spur Showcase Video on YouTube" width="880" />
  </a>
  <br />
  <sub><strong>▶ Watch the full 2.5-minute walkthrough on YouTube (<a href="https://www.youtube.com/watch?v=MGuXyDLHOOk">youtu.be/MGuXyDLHOOk</a>)</strong></sub>
  <br /><br />
  <img src="docs/assets/spur-tour.gif" alt="Spur Walkthrough — Landing, Auth, Chat Studio, Thinking Modes, Templates, Idea Board, Mind Map, and Settings" width="880" />
</div>

---

## Why Spur vs. Standard Chat?

Linear chat threads bury your best ideas under scrollback. Spur turns raw brainstorms into structured, exportable artifacts:

| Capability | Standard AI Chat | Spur |
| :--- | :--- | :--- |
| **Ideation Structure** | Single blank prompt | **SCAMPER**, **Six Thinking Hats**, **Idea Shower**, and **7 guided templates** + custom template builder |
| **Concept Capture** | Copy-paste manually | **One-click / Auto Idea Extraction** onto a **Kanban Idea Board** (`Raw` → `Refined` → `Actionable`) |
| **Iteration & Lineage** | Re-prompt from scratch | **Expand, Challenge, Combine, Reframe** with parent → child links |
| **Visual Synthesis** | Flat text | Interactive `@xyflow/react` **Mind Map** (Tree / Radial + **AI Organize**) |
| **Cost & Key Privacy** | Usage fees / hosted keys | **Hard `$0` OpenRouter guardrail** + **Windows Credential Manager** on Desktop & **`AES-256-GCM` encrypted cross-device key sync** across Web & Mobile |
| **Distribution & Mobile** | Browser tab only | Live **Web App** (`idea-forge-chatbot.vercel.app`) with mobile-responsive studio, direct **`.exe` / `.msi` / `.zip` Desktop download** on the web, and **Tauri 2.0** signed auto-updates |
| **Export & Offline** | Manual screenshots | Clean **Markdown**, **JSON**, and **PDF** exports; runs natively offline-ready via **Tauri 2.0** |

| Daylight Minimal *(Light)* | Matte Obsidian *(Dark)* |
| :---: | :---: |
| <img src="docs/assets/landing-light.png" alt="Spur Light Mode — Daylight Minimal" width="430" /> | <img src="docs/assets/landing-dark.png" alt="Spur Dark Mode — Matte Obsidian" width="430" /> |

> Detailed feature walkthroughs, gallery screenshots, and shortcuts live in **[docs/USER_GUIDE.md](docs/USER_GUIDE.md)**.

---

## Architecture at a Glance

One **React 19 + Vite 8** SPA (`frontend/`) and one shared **Rust Axum** engine (`core-rust/`) power both:
- **`src-tauri/`** — Native Windows desktop app with OS Keychain key storage, per-launch loopback token security, Bearer JWT + cookie auth across WebView2, SQLite in AppData, and signed auto-updates.
- **`web-server/`** — Standalone `spur-web-server` binary serving `/api/*` + optional static SPA assets for self-hosting or cloud containers.

*(The original Python FastAPI prototype is preserved on the `archive/python-backend` branch; see **[ARCHITECTURE.md](ARCHITECTURE.md)** for full design tradeoffs, security details, and SSE streaming flow.)*

---

## Quick Start

### Option A — Use Live Web App or Download Desktop App (Windows)

Try the live web app directly at **[idea-forge-chatbot.vercel.app](https://idea-forge-chatbot.vercel.app)** (desktop & mobile friendly — your API key syncs `AES-256-GCM` encrypted across devices on your account), grab the latest signed installer (`.exe` / `.msi`) or portable `.zip` directly from the website / **[Releases](https://github.com/rkravikr/idea-forge-chatbot/releases)**, or build from source:

```powershell
# Prerequisites: Node.js 20+, Rust (rustup), VS C++ Build Tools, WebView2
npm --prefix frontend ci
npm --prefix frontend run tauri dev     # Live dev window (Vite + embedded Rust loopback server)
npm --prefix frontend run tauri build   # Release installers in target/release/bundle/
```

> **Note:** Installed Desktop builds run standalone and do **not** read a repo `.env` file — enter your free OpenRouter API key during **Create your workspace** or in **Settings → Model Selection** (saved locally in Windows Credential Manager).

---

### Option B — Run Unified Rust Web Server (`spur-web-server`)

<details open>
<summary><strong>macOS / Linux (bash)</strong></summary>

```bash
cp .env.example .env                    # Optional: set OPENROUTER_API_KEY (or enter at signup)
cd frontend && npm ci && npm run build && cd ..
SPUR_SERVE_FRONTEND=1 cargo run -p spur-web-server
```

</details>

<details>
<summary><strong>Windows (PowerShell)</strong></summary>

```powershell
Copy-Item .env.example .env             # Optional: set OPENROUTER_API_KEY (or enter at signup)
cd frontend; npm ci; npm run build; cd ..
$env:SPUR_SERVE_FRONTEND = "1"
cargo run -p spur-web-server
```

</details>

Open **`http://localhost:3001`** — the Rust server serves both `/api/*` and the built React SPA.
*(For Vite hot-reload during development, run `cargo run -p spur-web-server` in one terminal and `npm --prefix frontend run dev` in another.)*

---

## Deploying Web (Vercel + Render / Railway / Fly.io)

1. **Frontend on Vercel:** Deploy the `frontend/` directory ([`frontend/vercel.json`](frontend/vercel.json) handles React Router rewrites) with `VITE_API_URL` pointing to your deployed backend URL.
2. **Backend on Render / Railway / Fly.io:** Deploy using the root [`Dockerfile`](Dockerfile), attach a persistent disk at `/data`, and set:
   - `APP_ENV=production`
   - `SECRET_KEY=<32+ random characters>`
   - `AUTH_COOKIE_SAMESITE=none` *(for cross-origin Vercel → API cookies; Bearer JWT headers are also sent automatically)*
   - `CORS_ORIGINS=["https://your-app.vercel.app"]`

---

## Verification & Documentation

```bash
# Frontend: TypeScript strict check, ESLint, Vitest, Vite production build
npm --prefix frontend run typecheck && npm --prefix frontend run lint && npm --prefix frontend test

# Rust workspace: core integration/mocked OpenRouter tests + compile check
cargo test --workspace && cargo check --workspace
```

- **[ARCHITECTURE.md](ARCHITECTURE.md)** — Engineering decisions, security model, and fallback design
- **[docs/USER_GUIDE.md](docs/USER_GUIDE.md)** — Complete walkthrough, Cognitive Lenses, Idea Board, Mind Map, & Keyboard Shortcuts
- **[docs/API_REFERENCE.md](docs/API_REFERENCE.md)** — REST & SSE endpoints and custom security headers
- **[LICENSE](LICENSE)** — MIT License
