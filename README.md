# IdeaForge — AI Brainstorming & Idea Generator Chatbot

> **Note on Project Name:** `IdeaForge` is a temporary working name centralized in `.env` (`APP_NAME` / `NEXT_PUBLIC_APP_NAME`) and `frontend/src/lib/constants.ts` for easy single-point rebranding.

An interactive, dark-aesthetic AI brainstorming workspace built with **Next.js (App Router)**, **FastAPI**, **SQLite + SQLAlchemy + Alembic**, **React Flow (`@xyflow/react`)**, and **strict free-only OpenRouter models**.

---

## Key Capabilities

- **Strict Free-Only AI Guardrail:** Only `"auto"`, `:free` model IDs, and `openrouter/free` with verified `$0 / $0` text pricing are permitted. Explicit paid models (`openai/gpt-4o`, `anthropic/claude-*`, unverified variants) are rejected with HTTP `400` before reaching OpenRouter.
- **JWT Cookie Authentication:** Registration, login, logout, bcrypt password hashing, `httpOnly` JWT cookies (`GET /api/auth/me`), and strict user-level data isolation across every session, idea, mind map, and export endpoint.
- **SSE Streaming Brainstorm Chat:** Real-time Server-Sent Events streaming with pre-token free fallback, persisted conversation history, and route-synced session URLs (`/chat/[sessionId]`).
- **Structured Frameworks & Templates:**
  - **7 Built-in Templates** + Custom Template Builder (`Product Ideas`, `Startup Ideas`, `Content & Blog Ideas`, `Problem Solving`, `Creative Writing`, `SWOT Analysis`, `Rapid Pitch`).
  - **SCAMPER** (7 guided lenses `S`–`R`), **Six Thinking Hats** (`white`, `red`, `black`, `yellow`, `green`, `blue` with per-hat temperature & routing), and **Idea Shower** (Temp `1.0` burst ideation).
- **Idea Extraction & Kanban Board (`/ideas/[sessionId]`):**
  - Automatic (`Auto-extract: On/Off`) & manual AI + deterministic markdown/JSON idea extraction with duplicate suppression.
  - Kanban/Grid Idea Cards with 1–5 priority stars, status workflow (`raw` → `refined` → `actionable` → `archived`), inline editing, tags, and search/category filters.
- **AI Idea Refinement (`Expand`, `Combine`, `Challenge`, `Reframe`):**
  - Derived cards preserve non-destructive parent-child lineage (`parent_idea_id`) while persisting structured analysis directly into session chat history.
- **Interactive Mind Map (`/mindmap/[sessionId]`):**
  - Powered by `@xyflow/react` with horizontal **Tree** and 360° **Radial** auto-layouts, status color coding, animated refinement edges, MiniMap, AI thematic branch clustering, and node details inspector.
- **Multi-Format Export (`.md`, `.json`, `.pdf`):**
  - Download formatted Markdown, machine-readable JSON, or vector PDF reports (`fpdf2`) with live document preview and clipboard copy.
- **Keyboard-First Navigation:** Press `Ctrl+K` / `Cmd+K` anywhere in the dashboard to open the **Quick Jump Command Palette**.

---

## Project Structure

```text
chatbot/
├── backend/                # FastAPI API, SQLAlchemy models, Alembic migrations, pytest suite
├── frontend/               # Next.js 16 App Router UI, Tailwind v4, shadcn/ui, Vitest suite
├── .env.example            # Root environment template
├── PLAN.md                 # System architecture & 12-phase design blueprint
└── PROGRESS_LOG.md         # Full phase-by-phase engineering & verification log
```

---

## Local Setup & Run Instructions

### 1. Environment Configuration
Copy `.env.example` to `.env` in the repository root and add a free OpenRouter API key from [openrouter.ai/keys](https://openrouter.ai/keys):

```powershell
Copy-Item .env.example .env
```

Minimal `.env` values:
```env
APP_NAME=IdeaForge
BACKEND_PORT=3001
SECRET_KEY=replace-with-a-random-32-plus-char-secret
DATABASE_URL=sqlite:///./backend/app.db
CORS_ORIGINS=["http://localhost:3000"]
OPENROUTER_API_KEY=sk-or-v1-...
OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
DEFAULT_MODEL=auto
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_APP_NAME=IdeaForge
```

### 2. Backend Setup (FastAPI + SQLite)

```powershell
cd backend
uv venv .venv
uv pip install --python .venv\Scripts\python.exe -e ".[dev]"
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\python.exe -m app.seed
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 3001
```

Backend API runs at `http://localhost:3001` (Swagger docs at `http://localhost:3001/docs`).

### 3. Frontend Setup (Next.js)

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## Verification & Quality Checks

### Backend
```powershell
cd backend
.\.venv\Scripts\ruff.exe check .
.\.venv\Scripts\alembic.exe check
.\.venv\Scripts\python.exe -m pytest -v
```

### Frontend
```powershell
cd frontend
npm run typecheck
npm run lint
npm test
npm run build
```
