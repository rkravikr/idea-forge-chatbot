# 🧠 IdeaForge — Architecture & Design Plan

> **Working name: "IdeaForge"** — This is a **temporary placeholder name**. The
> final product name, logo, branding, color identity, and marketing copy will be
> decided later. All references to "IdeaForge" in code (env vars, page titles,
> metadata) should be centralized so a single rename propagates everywhere.

> **A full-featured, AI-powered brainstorming and idea generator chatbot.**
> Built with Next.js · FastAPI · OpenRouter · SQLite · shadcn/ui

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [High-Level Architecture](#2-high-level-architecture)
3. [AI Backend — OpenRouter Free Models](#3-ai-backend--openrouter-free-models)
4. [Core Features (Phased)](#4-core-features-phased)
5. [Database Schema](#5-database-schema)
6. [UI/UX Design](#6-uiux-design)
7. [AI & Prompt Engineering Strategy](#7-ai--prompt-engineering-strategy)
8. [API Design (FastAPI)](#8-api-design-fastapi)
9. [Project Structure](#9-project-structure)
10. [Key Technical Decisions](#10-key-technical-decisions)
11. [User Flow](#11-user-flow)
12. [Tech Stack Summary](#12-tech-stack-summary)
13. [Implementation Order](#13-implementation-order)
14. [Environment Variables](#14-environment-variables)
15. [Future Considerations](#15-future-considerations)

---

## 1. Project Overview

| Aspect              | Decision                                                   |
| ------------------- | ---------------------------------------------------------- |
| **Product**         | AI-powered brainstorming & idea generation chatbot         |
| **Name**            | _IdeaForge_ (temporary — TBD, see branding note above)    |
| **AI Backend**      | OpenRouter free models (auto-select best available)        |
| **Frontend**        | Next.js 14+ (App Router) — UI only                        |
| **Backend**         | FastAPI (Python) — all logic, AI, DB, auth                 |
| **UI Library**      | shadcn/ui + Tailwind CSS                                   |
| **Database**        | SQLite via SQLAlchemy + Alembic                            |
| **Auth**            | JWT tokens (httpOnly cookies)                              |
| **Streaming**       | Server-Sent Events (SSE) — FastAPI → Next.js              |
| **Visualization**   | React Flow (auto-generated mind maps)                      |
| **Deployment**      | Local only (v1)                                            |
| **Language**        | English only (v1)                                          |
| **Project Layout**  | Monorepo (`/frontend` + `/backend`)                        |

---

## 2. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                        BROWSER (Client)                             │
│                                                                     │
│   Next.js App (React)                                               │
│   ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐              │
│   │  Chat UI │ │ Mind Map │ │Templates │ │  Export  │              │
│   │(shadcn/ui│ │(ReactFlow│ │ Selector │ │  Dialog  │              │
│   │+Tailwind)│ │  + D3)   │ │          │ │(MD/PDF)  │              │
│   └────┬─────┘ └────┬─────┘ └────┬─────┘ └────┬─────┘              │
│        │             │            │             │                    │
│        └─────────────┴────────────┴─────────────┘                   │
│                          │                                          │
│                   HTTP + SSE (fetch / EventSource)                  │
└──────────────────────────┬──────────────────────────────────────────┘
                           │
                    localhost:3001
                           │
┌──────────────────────────┴──────────────────────────────────────────┐
│                      FastAPI Backend                                │
│                                                                     │
│   ┌──────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐  │
│   │ Auth     │ │ Chat/Stream  │ │  Brainstorm  │ │   Export     │  │
│   │ (JWT)    │ │  Controller  │ │  Framework   │ │   Engine     │  │
│   │          │ │              │ │  Engine      │ │  (MD/PDF/    │  │
│   │          │ │              │ │              │ │   JSON)      │  │
│   └────┬─────┘ └──────┬───────┘ └──────┬───────┘ └──────┬───────┘  │
│        │               │               │                │          │
│        └───────────────┴───────────────┴────────────────┘          │
│                          │                │                         │
│                   SQLAlchemy ORM    OpenRouter API                  │
│                          │          (HTTPS)                         │
│                          │                │                         │
│                    ┌─────┴─────┐   ┌──────┴──────┐                  │
│                    │  SQLite   │   │ OpenRouter  │                  │
│                    │  (local)  │   │  Free Tier  │                  │
│                    └───────────┘   └─────────────┘                  │
└─────────────────────────────────────────────────────────────────────┘
```

### Request/Response Flow

```
1. User types message in Next.js chat UI
2. Frontend POSTs to FastAPI /api/chat/stream
3. FastAPI:
   a. Authenticates JWT from httpOnly cookie
   b. Loads session context + history from SQLite
   c. Builds layered system prompt (base + framework + context + action)
   d. Calls OpenRouter API with streaming enabled
   e. Streams response back to frontend via SSE
   f. On completion: saves message + extracts ideas → SQLite
4. Frontend renders streamed tokens in real-time
5. Idea cards and mind map update after stream completes
```

---

## 3. AI Backend — OpenRouter Free Models

### Why OpenRouter?

- **Zero cost** — Free tier models are genuinely free (no credit card needed)
- **No local GPU** — No need to install Ollama or download 8GB+ model files
- **OpenAI-compatible API** — Standard `/v1/chat/completions` format
- **Model variety** — Access to multiple providers (Meta, Google, NVIDIA, DeepSeek)
- **Built-in auto-router** — `openrouter/free` endpoint handles model selection

### Recommended Free Models (Auto-Select Pool)

The app will maintain a curated tier list. The auto-select engine picks the
highest-tier available model, with fallback to lower tiers if rate-limited.

| Tier     | Model                              | Strengths                                      | Best For                              |
| -------- | ---------------------------------- | ---------------------------------------------- | ------------------------------------- |
| **S**    | `deepseek/deepseek-r1:free`        | Exceptional reasoning, deep logic              | Complex ideation, challenge mode      |
| **S**    | `google/gemma-4-31b-it:free`       | Strong general intelligence, multi-modal       | General brainstorming, templates      |
| **A**    | `nvidia/nemotron-3-ultra:free`     | Long context (up to 1M tokens), orchestration  | Long sessions, idea refinement        |
| **A**    | `meta-llama/llama-4-*:free`        | Reliable instruction-following, coding logic   | Structured frameworks, SCAMPER        |
| **B**    | `nvidia/nemotron-3.5-super-vl:free`| Multi-modal, good general quality              | Fallback general use                  |
| **Auto** | `openrouter/free`                  | Auto-selects any available free model           | Ultimate fallback                     |

### Auto-Select Strategy

```python
# Pseudocode for model selection
async def select_model(task_type: str) -> str:
    """
    1. Try S-tier model matching the task type
    2. If rate-limited (429), try next S-tier
    3. Fall through A-tier, then B-tier
    4. Ultimate fallback: openrouter/free (meta-router)
    """
    tier_map = {
        "brainstorm": ["deepseek-r1:free", "gemma-4-31b-it:free"],
        "refine":     ["nemotron-3-ultra:free", "deepseek-r1:free"],
        "challenge":  ["deepseek-r1:free", "gemma-4-31b-it:free"],
        "general":    ["gemma-4-31b-it:free", "llama-4:free"],
    }
    models = tier_map.get(task_type, tier_map["general"])
    for model in models:
        if await is_available(model):
            return model
    return "openrouter/free"  # ultimate fallback
```

### Rate Limits (Free Tier)

| Metric               | Limit                                 |
| -------------------- | ------------------------------------- |
| Requests per minute  | ~20 RPM                               |
| Requests per day     | ~200–1,000 (varies by account age)    |
| Context window       | Model-dependent (8K–128K+ tokens)     |

> The app will display a subtle rate-limit indicator and queue requests if
> limits are approached.

### OpenRouter API Integration

```python
# OpenAI-compatible — use the openai Python SDK
from openai import AsyncOpenAI

client = AsyncOpenAI(
    base_url="https://openrouter.ai/api/v1",
    api_key=os.getenv("OPENROUTER_API_KEY"),  # free key from openrouter.ai
)

async def stream_chat(messages, model):
    response = await client.chat.completions.create(
        model=model,
        messages=messages,
        stream=True,
        extra_headers={
            "HTTP-Referer": "http://localhost:3000",
            "X-Title": "IdeaForge",
        },
    )
    async for chunk in response:
        yield chunk.choices[0].delta.content or ""
```

### Strict Free-Only Model Enforcement (Hard Rule)

- `OPENROUTER_BASE_URL` remains `https://openrouter.ai/api/v1` (OpenRouter serves all models from one endpoint; cost depends on the requested `model` ID).
- **Zero-paid-model guarantee (enforced in backend `ai_service.py`):**
  1. Every requested or auto-selected model ID must be either `openrouter/free` or end with `:free`.
  2. Live model discovery (`GET /api/v1/models`) filters strictly for zero pricing (`pricing.prompt == "0"` and `pricing.completion == "0"`); any non-free model ID is rejected server-side before making an outbound completion call.
  3. Fallback chains only step between verified `:free` models and `openrouter/free` — never to paid models.
  4. Automated tests must assert paid model IDs are blocked.

---

## 4. Core Features (Phased)

### Phase 1 — Foundation (MVP)

> Get the basic chat + brainstorming loop working end-to-end.

- [ ] Project scaffolding (monorepo: Next.js frontend + FastAPI backend)
- [ ] FastAPI project setup (SQLAlchemy, Alembic, Pydantic schemas)
- [ ] Next.js project setup (Tailwind, shadcn/ui, dark theme)
- [ ] User auth — register, login, logout (JWT + httpOnly cookies)
- [ ] OpenRouter integration with streaming (SSE)
- [ ] Chat interface with real-time streaming display
- [ ] Basic brainstorming system prompt
- [ ] Session CRUD — create, list, rename, delete brainstorm sessions
- [ ] Message persistence — save all chat messages to SQLite
- [ ] Responsive sidebar + main chat area layout
- [ ] Ollama status replaced with OpenRouter health check
- [ ] Model selector dropdown (curated free models + auto-select)

### Phase 2 — Brainstorming Frameworks

> Structured ideation methods that guide the AI's behavior.

- [ ] **Template system** with built-in templates:
  - Product Ideas
  - Content/Blog Ideas
  - Startup Ideas
  - Problem Solving
  - Creative Writing Prompts
  - Marketing Campaigns
  - Feature Brainstorm
  - Custom (user-defined)
- [ ] **SCAMPER framework** — step-by-step guided mode
  - **S**ubstitute → **C**ombine → **A**dapt → **M**odify → **P**ut to other use → **E**liminate → **R**everse
  - Each step has its own system prompt injection
  - Progress indicator showing current step
- [ ] **Six Thinking Hats** — perspective switching mode
  - ⚪ White (Facts) → 🔴 Red (Feelings) → ⚫ Black (Caution) → 🟡 Yellow (Optimism) → 🟢 Green (Creativity) → 🔵 Blue (Process)
  - Visual hat indicator, can jump between hats
- [ ] **Idea Shower** — rapid-fire mode (high temperature, minimal filtering)
- [ ] Framework-aware prompts that dynamically adjust AI behavior

### Phase 3 — Idea Refinement & Intelligence

> AI-powered tools to work with generated ideas.

- [ ] **Idea extraction** — AI identifies discrete ideas from chat and creates structured cards
- [ ] **Expand** — Take a seed idea and flesh it out in depth
- [ ] **Combine** — Select 2+ ideas, AI merges into novel hybrid
- [ ] **Challenge** — Devil's advocate: find weaknesses, risks, blind spots
- [ ] **Reframe** — Look at an idea from a different angle, audience, or industry
- [ ] **Rank** — AI-assisted prioritization (feasibility × novelty × impact matrix)
- [ ] **Idea Cards** — structured display with:
  - Title, description, category
  - Tags (auto-generated)
  - Priority score (1–5)
  - Status: `raw` → `refined` → `actionable` → `archived`
  - Parent/child relationships (for expanded/combined ideas)

### Phase 4 — Visualization & Export

> See ideas spatially and take them out of the app.

- [ ] **Mind Map** (React Flow)
  - AI auto-generates node structure from ideas
  - Central topic → branches → leaf ideas
  - Color-coded by category/status
  - Interactive: pan, zoom, click to view idea details
  - Auto-layout algorithm for clean presentation
- [ ] **Export to Markdown** — full session with ideas formatted
- [ ] **Export to PDF** — polished document via html2pdf
- [ ] **Export to JSON** — structured data (ideas, relationships, metadata)
- [ ] **Copy to clipboard** — quick share individual ideas

---

## 5. Database Schema

### Entity-Relationship Overview

```
User ──┬── Session ──┬── Message
       │             └── Idea ──── Idea (parent-child)
       │
       └── (preferences stored in User.settings)

Template (standalone, seeded at startup)
  └── used by Session.templateId
```

### Table Definitions

#### `users`

| Column        | Type     | Constraints        |
| ------------- | -------- | ------------------ |
| id            | UUID     | PK                 |
| name          | VARCHAR  | NOT NULL           |
| email         | VARCHAR  | UNIQUE, NOT NULL   |
| password_hash | VARCHAR  | NOT NULL           |
| settings      | JSON     | DEFAULT '{}'       |
| created_at    | DATETIME | DEFAULT NOW        |
| updated_at    | DATETIME | DEFAULT NOW        |

#### `sessions`

| Column      | Type     | Constraints                                    |
| ----------- | -------- | ---------------------------------------------- |
| id          | UUID     | PK                                             |
| user_id     | UUID     | FK → users.id, NOT NULL                        |
| title       | VARCHAR  | NOT NULL                                       |
| framework   | ENUM     | 'freeform', 'scamper', 'sixhats', 'template'  |
| template_id | UUID     | FK → templates.id, NULLABLE                    |
| status      | ENUM     | 'active', 'archived'                           |
| model       | VARCHAR  | Model used (or 'auto')                         |
| settings    | JSON     | Temperature, etc.                              |
| created_at  | DATETIME | DEFAULT NOW                                    |
| updated_at  | DATETIME | DEFAULT NOW                                    |

#### `messages`

| Column      | Type     | Constraints                        |
| ----------- | -------- | ---------------------------------- |
| id          | UUID     | PK                                 |
| session_id  | UUID     | FK → sessions.id, NOT NULL         |
| role        | ENUM     | 'user', 'assistant', 'system'      |
| content     | TEXT     | NOT NULL                           |
| metadata    | JSON     | Refinement type, framework step    |
| order_index | INTEGER  | NOT NULL                           |
| created_at  | DATETIME | DEFAULT NOW                        |

#### `ideas`

| Column          | Type     | Constraints                                    |
| --------------- | -------- | ---------------------------------------------- |
| id              | UUID     | PK                                             |
| session_id      | UUID     | FK → sessions.id, NOT NULL                     |
| message_id      | UUID     | FK → messages.id, NULLABLE                     |
| title           | VARCHAR  | NOT NULL                                       |
| description     | TEXT     |                                                |
| category        | VARCHAR  |                                                |
| tags            | JSON     | Array of strings                               |
| priority        | INTEGER  | 1–5                                            |
| status          | ENUM     | 'raw', 'refined', 'actionable', 'archived'    |
| parent_idea_id  | UUID     | FK → ideas.id, NULLABLE (self-referential)     |
| created_at      | DATETIME | DEFAULT NOW                                    |
| updated_at      | DATETIME | DEFAULT NOW                                    |

#### `templates`

| Column        | Type     | Constraints                |
| ------------- | -------- | -------------------------- |
| id            | UUID     | PK                         |
| name          | VARCHAR  | NOT NULL                   |
| description   | TEXT     |                            |
| category      | VARCHAR  |                            |
| system_prompt | TEXT     | NOT NULL                   |
| steps         | JSON     | Guided steps (optional)    |
| is_built_in   | BOOLEAN  | DEFAULT true               |
| created_at    | DATETIME | DEFAULT NOW                |

---

## 6. UI/UX Design

### Design System

| Aspect           | Specification                                                      |
| ---------------- | ------------------------------------------------------------------ |
| **Theme**        | Dark-only (sleek, minimal — Linear/Vercel/Raycast inspired)        |
| **Background**   | Charcoal grays: `#09090b` → `#18181b` → `#27272a`                 |
| **Surface**      | Cards/panels: `#1c1c1f` with `#2a2a2e` borders                    |
| **Accent**       | Purple/Violet: `#8b5cf6` (primary) → `#a78bfa` (hover/light)     |
| **Text**         | Primary: `#fafafa`, Secondary: `#a1a1aa`, Muted: `#71717a`       |
| **Borders**      | Subtle: `1px solid #2a2a2e`                                       |
| **Corners**      | Sharp/boxy: `border-radius: 4px` (max `6px` for cards)            |
| **Glow Effects** | Purple glow on focus/hover: `box-shadow: 0 0 12px #8b5cf620`     |
| **Gradients**    | Subtle dark-to-darker backgrounds, soft violet washes on headers   |
| **Animations**   | Framer Motion — fade, slide, scale (200–300ms ease-out)            |
| **Typography**   | Geist Sans (or Inter fallback), monospace: Geist Mono              |
| **Font Sizes**   | Base: 14px, Headings: 18–28px, Small: 12px                        |

### Layout Structure

```
┌──────────────────────────────────────────────────────────────────────┐
│  🧠 IdeaForge (temp)                       [Model ▾] [User] [⚙️]   │
│  ─────────────────────────────────────────────────────────────────── │
├─────────────────┬────────────────────────────────────────────────────┤
│                 │                                                    │
│   SIDEBAR       │   MAIN CONTENT AREA                                │
│   (260px)       │                                                    │
│                 │   ┌────────────────────────────────────────────┐   │
│  ┌───────────┐  │   │  Session: "Sustainable Fashion Startup"   │   │
│  │ + New     │  │   │  Framework: SCAMPER  Step 3/7 ━━━━━░░░░   │   │
│  │  Session  │  │   ├────────────────────────────────────────────┤   │
│  ├───────────┤  │   │                                            │   │
│  │           │  │   │  🤖 AI                                     │   │
│  │ RECENT    │  │   │  Here are 5 ideas for adapting existing    │   │
│  │           │  │   │  fashion supply chains...                  │   │
│  │ ● Active  │  │   │                                            │   │
│  │   session │  │   │  1. **Modular Garments** — Clothes with    │   │
│  │ ○ Past    │  │   │     interchangeable components...          │   │
│  │   session │  │   │  2. **Textile Passport** — Blockchain...   │   │
│  │ ○ Past    │  │   │                                            │   │
│  │   session │  │   │  ┌────────┐ ┌──────────┐ ┌────────────┐   │   │
│  │           │  │   │  │ Expand │ │ Challenge│ │  Combine   │   │   │
│  ├───────────┤  │   │  └────────┘ └──────────┘ └────────────┘   │   │
│  │           │  │   │                                            │   │
│  │ TEMPLATES │  │   │  👤 You                                    │   │
│  │           │  │   │  Expand on idea #1 — the modular           │   │
│  │ ◇ Product │  │   │  garments concept                          │   │
│  │ ◇ Startup │  │   │                                            │   │
│  │ ◇ Content │  │   │  🤖 AI                                     │   │
│  │ ◇ Problem │  │   │  █████████░░ streaming...                  │   │
│  │   Solving │  │   │                                            │   │
│  │ ◇ Custom  │  │   ├────────────────────────────────────────────┤   │
│  ├───────────┤  │   │                                            │   │
│  │           │  │   │  💬 Describe your brainstorm topic...       │   │
│  │FRAMEWORKS │  │   │                                            │   │
│  │           │  │   │                     [🎯 Framework] [Send ➤]│   │
│  │ ⬡ SCAMPER │  │   └────────────────────────────────────────────┘   │
│  │ ⬡ 6 Hats  │  │                                                    │
│  │ ⬡ Free    │  │   ┌──────────┐ ┌──────────┐ ┌──────────────┐      │
│  │ ⬡ Shower  │  │   │ 📊 Map   │ │ 💡 Ideas │ │ 📤 Export    │      │
│  │           │  │   └──────────┘ └──────────┘ └──────────────┘      │
│  └───────────┘  │                                                    │
│                 │                                                    │
└─────────────────┴────────────────────────────────────────────────────┘
```

### Component Inventory

| Component             | Purpose                                              | Library / Approach           |
| --------------------- | ---------------------------------------------------- | ---------------------------- |
| `Sidebar`             | Navigation — sessions, templates, frameworks         | Custom + shadcn ScrollArea   |
| `SessionList`         | List of past/active brainstorm sessions              | shadcn + custom              |
| `ChatArea`            | Main conversation with streaming messages            | Custom + shadcn ScrollArea   |
| `MessageBubble`       | Individual message with inline action buttons        | shadcn Card + custom         |
| `ChatInput`           | Text input with framework selector, send button      | shadcn Textarea + Button     |
| `StreamingIndicator`  | Animated dots / progress while AI is generating      | Framer Motion                |
| `IdeaCard`            | Structured idea display: tags, priority, status      | shadcn Card + Badge          |
| `IdeaBoard`           | Grid/list view of all ideas in a session             | CSS Grid + shadcn            |
| `IdeaActions`         | Expand, Combine, Challenge, Reframe buttons          | shadcn Button + DropdownMenu |
| `TemplatePicker`      | Modal to choose brainstorming template               | shadcn Dialog + RadioGroup   |
| `FrameworkPanel`      | Step indicator + guide for SCAMPER / Six Hats        | shadcn Tabs + Progress       |
| `MindMapView`         | Visual tree of ideas and relationships               | React Flow                   |
| `ExportDialog`        | Choose format (MD / PDF / JSON) and export           | shadcn Dialog + Select       |
| `ModelSelector`       | Dropdown to pick AI model or enable auto-select      | shadcn Select                |
| `SettingsSheet`       | User preferences, theme, AI config                   | shadcn Sheet + Form          |
| `Header`              | Top bar with branding, model selector, user menu     | Custom                       |
| `AuthForms`           | Login + Register pages                               | shadcn Form + Input          |

### Design Principles

1. **Chat-first** — The primary interaction is conversational; structured tools are secondary and appear contextually
2. **Progressive disclosure** — Start simple (just a chat), reveal power features (frameworks, refinement, mind map) as users explore
3. **Ideas are first-class objects** — Ideas extracted from chat can be promoted to cards, refined, organized, and exported independently
4. **Non-destructive** — Every idea version is preserved; refinement creates new branches, never overwrites
5. **Dark-only for v1** — Fully committed to the dark aesthetic; light mode can be added later if requested
6. **Keyboard-friendly** — `Enter` to send, `Shift+Enter` for newline, `Cmd/Ctrl+K` for command palette

---

## 7. AI & Prompt Engineering Strategy

### Layered System Prompt Architecture

```
┌────────────────────────────────────────────────────────────┐
│                    BASE SYSTEM PROMPT                      │
│                                                            │
│  "You are IdeaForge, a creative brainstorming assistant.   │
│   Your role is to help users generate, refine, and         │
│   evaluate ideas. Be creative, specific, and actionable.   │
│   Format ideas with clear titles and descriptions.         │
│   Always number your ideas for easy reference."            │
│                                                            │
├────────────────────────────────────────────────────────────┤
│              FRAMEWORK LAYER (injected if active)          │
│                                                            │
│  SCAMPER example (Step 3 — Adapt):                         │
│  "You are now in the ADAPT step of SCAMPER. Help the user  │
│   adapt their idea by asking: What else is like this?      │
│   What other ideas does this suggest? What could I copy    │
│   or borrow from another domain?"                          │
│                                                            │
│  Six Hats example (Green Hat):                             │
│  "You are wearing the GREEN hat (Creativity). Focus        │
│   entirely on generating new ideas, alternatives, and      │
│   possibilities. No criticism allowed in this mode."       │
│                                                            │
├────────────────────────────────────────────────────────────┤
│              CONTEXT LAYER (always present)                │
│                                                            │
│  - Session topic/goal: "Sustainable fashion startup ideas" │
│  - Current ideas list (summarized titles + statuses)       │
│  - Framework progress: "SCAMPER Step 3 of 7"              │
│  - User preferences: temperature, creativity level         │
│                                                            │
├────────────────────────────────────────────────────────────┤
│              ACTION LAYER (injected for refinements)       │
│                                                            │
│  EXPAND: "Take this idea and flesh it out in detail.       │
│           Add implementation steps, potential challenges,   │
│           and opportunities."                              │
│                                                            │
│  COMBINE: "Merge these ideas into a novel hybrid.          │
│            Find the synergies and create something new."   │
│                                                            │
│  CHALLENGE: "Be a devil's advocate. Find weaknesses,       │
│              risks, blind spots, and hard questions."      │
│                                                            │
│  REFRAME: "Look at this idea from a completely different   │
│            perspective, audience, or industry."            │
│                                                            │
├────────────────────────────────────────────────────────────┤
│              OUTPUT FORMAT LAYER (always present)          │
│                                                            │
│  "When generating ideas, also output a JSON block at the   │
│   end (fenced with ```json) containing structured idea     │
│   data: title, description, tags, category. This will be   │
│   parsed automatically for the idea board and mind map."   │
└────────────────────────────────────────────────────────────┘
```

### Temperature Strategy

| Mode / Action       | Temperature | Reasoning                                |
| -------------------- | ----------- | ---------------------------------------- |
| Free brainstorm      | 0.9–1.0     | Maximum creativity, divergent thinking   |
| Idea Shower          | 1.0         | No filter, rapid fire                    |
| SCAMPER steps        | 0.7–0.8     | Creative but structured                  |
| Six Hats             | 0.6–0.9     | Varies by hat (Black=0.6, Green=0.9)     |
| Expand               | 0.6–0.7     | Detailed, coherent expansion             |
| Combine              | 0.8         | Creative synthesis                       |
| Challenge            | 0.4–0.5     | Analytical, critical, logical            |
| Reframe              | 0.8–0.9     | Fresh perspectives                       |
| Rank / Prioritize    | 0.3–0.4     | Objective, consistent evaluation         |

### Mind Map Auto-Generation

The AI will be prompted to output structured JSON for mind map nodes:

```json
{
  "topic": "Sustainable Fashion",
  "branches": [
    {
      "label": "Materials",
      "ideas": [
        { "id": "idea-1", "title": "Recycled Ocean Plastic Fabric" },
        { "id": "idea-2", "title": "Mushroom Leather" }
      ]
    },
    {
      "label": "Business Model",
      "ideas": [
        { "id": "idea-3", "title": "Subscription Wardrobe" },
        { "id": "idea-4", "title": "Repair-First Guarantee" }
      ]
    }
  ]
}
```

React Flow will render this as an interactive node graph with auto-layout.

---

## 8. API Design (FastAPI)

### Auth Endpoints

| Method | Path                | Description                | Auth     |
| ------ | ------------------- | -------------------------- | -------- |
| POST   | `/api/auth/register`| Create new account         | Public   |
| POST   | `/api/auth/login`   | Login, receive JWT cookie  | Public   |
| POST   | `/api/auth/logout`  | Clear JWT cookie           | Public   |
| GET    | `/api/auth/me`      | Get current user info      | Required |

### Session Endpoints

| Method | Path                            | Description                        | Auth     |
| ------ | ------------------------------- | ---------------------------------- | -------- |
| GET    | `/api/sessions`                 | List user's sessions               | Required |
| POST   | `/api/sessions`                 | Create new session                 | Required |
| GET    | `/api/sessions/{id}`            | Get session details                | Required |
| PATCH  | `/api/sessions/{id}`            | Update session (rename, archive)   | Required |
| DELETE | `/api/sessions/{id}`            | Delete session                     | Required |

### Chat Endpoints

| Method | Path                            | Description                        | Auth     |
| ------ | ------------------------------- | ---------------------------------- | -------- |
| GET    | `/api/sessions/{id}/messages`   | Get message history                | Required |
| POST   | `/api/chat/stream`              | Stream AI response (SSE)           | Required |
| POST   | `/api/chat/refine`              | Refinement action on an idea       | Required |

### Idea Endpoints

| Method | Path                            | Description                        | Auth     |
| ------ | ------------------------------- | ---------------------------------- | -------- |
| GET    | `/api/sessions/{id}/ideas`      | List ideas in a session            | Required |
| POST   | `/api/sessions/{id}/ideas`      | Create/extract idea                | Required |
| PATCH  | `/api/ideas/{id}`               | Update idea (status, priority)     | Required |
| DELETE | `/api/ideas/{id}`               | Delete idea                        | Required |
| GET    | `/api/sessions/{id}/mindmap`    | Get mind map structure (JSON)      | Required |

### Template & Model Endpoints

| Method | Path                            | Description                        | Auth     |
| ------ | ------------------------------- | ---------------------------------- | -------- |
| GET    | `/api/templates`                | List available templates           | Required |
| GET    | `/api/models`                   | List available OpenRouter models   | Required |
| GET    | `/api/models/status`            | Health check for OpenRouter        | Public   |

### Export Endpoints

| Method | Path                            | Description                        | Auth     |
| ------ | ------------------------------- | ---------------------------------- | -------- |
| GET    | `/api/export/{id}/markdown`     | Export session as Markdown          | Required |
| GET    | `/api/export/{id}/json`         | Export session as JSON              | Required |
| GET    | `/api/export/{id}/pdf`          | Export session as PDF               | Required |

---

## 9. Project Structure

```
e:\Projects\chatbot\
│
├── backend/                          # FastAPI (Python)
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py                   # FastAPI app entry, CORS, lifespan
│   │   ├── config.py                 # Settings (Pydantic BaseSettings)
│   │   ├── database.py               # SQLAlchemy engine, session factory
│   │   │
│   │   ├── models/                   # SQLAlchemy ORM models
│   │   │   ├── __init__.py
│   │   │   ├── user.py
│   │   │   ├── session.py
│   │   │   ├── message.py
│   │   │   ├── idea.py
│   │   │   └── template.py
│   │   │
│   │   ├── schemas/                  # Pydantic request/response schemas
│   │   │   ├── __init__.py
│   │   │   ├── auth.py
│   │   │   ├── session.py
│   │   │   ├── message.py
│   │   │   ├── idea.py
│   │   │   └── chat.py
│   │   │
│   │   ├── routers/                  # API route handlers
│   │   │   ├── __init__.py
│   │   │   ├── auth.py
│   │   │   ├── sessions.py
│   │   │   ├── chat.py               # Streaming chat + refinement
│   │   │   ├── ideas.py
│   │   │   ├── templates.py
│   │   │   ├── models.py             # OpenRouter model listing
│   │   │   └── export.py
│   │   │
│   │   ├── services/                 # Business logic layer
│   │   │   ├── __init__.py
│   │   │   ├── ai_service.py         # OpenRouter client, streaming, model select
│   │   │   ├── auth_service.py       # JWT creation, verification, hashing
│   │   │   ├── brainstorm_service.py # Framework engine, prompt building
│   │   │   ├── idea_service.py       # Idea extraction, refinement logic
│   │   │   ├── mindmap_service.py    # Mind map JSON generation
│   │   │   └── export_service.py     # MD / PDF / JSON export
│   │   │
│   │   ├── prompts/                  # System prompt templates
│   │   │   ├── __init__.py
│   │   │   ├── base.py               # Base brainstorming prompt
│   │   │   ├── scamper.py            # SCAMPER step prompts
│   │   │   ├── sixhats.py            # Six Thinking Hats prompts
│   │   │   ├── refinement.py         # Expand/Combine/Challenge/Reframe
│   │   │   └── templates.py          # Template-specific prompts
│   │   │
│   │   └── utils/
│   │       ├── __init__.py
│   │       ├── dependencies.py       # FastAPI dependencies (get_db, get_user)
│   │       └── helpers.py
│   │
│   ├── alembic/                      # Database migrations
│   │   ├── env.py
│   │   └── versions/
│   │
│   ├── seed.py                       # Seed built-in templates
│   ├── alembic.ini
│   ├── requirements.txt
│   └── pyproject.toml
│
├── frontend/                         # Next.js (React)
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx            # Root layout (dark theme, font, providers)
│   │   │   ├── page.tsx              # Landing → redirect to /chat
│   │   │   ├── globals.css           # Tailwind + custom dark theme vars
│   │   │   │
│   │   │   ├── (auth)/
│   │   │   │   ├── login/page.tsx
│   │   │   │   └── register/page.tsx
│   │   │   │
│   │   │   └── (dashboard)/
│   │   │       ├── layout.tsx        # Dashboard shell (sidebar + header)
│   │   │       ├── chat/
│   │   │       │   └── [sessionId]/page.tsx   # Main chat view
│   │   │       ├── ideas/
│   │   │       │   └── [sessionId]/page.tsx   # Idea board view
│   │   │       ├── mindmap/
│   │   │       │   └── [sessionId]/page.tsx   # Mind map view
│   │   │       └── settings/
│   │   │           └── page.tsx               # User & AI settings
│   │   │
│   │   ├── components/
│   │   │   ├── ui/                   # shadcn/ui primitives (auto-generated)
│   │   │   ├── chat/
│   │   │   │   ├── ChatArea.tsx
│   │   │   │   ├── MessageBubble.tsx
│   │   │   │   ├── ChatInput.tsx
│   │   │   │   └── StreamingIndicator.tsx
│   │   │   ├── ideas/
│   │   │   │   ├── IdeaCard.tsx
│   │   │   │   ├── IdeaBoard.tsx
│   │   │   │   └── IdeaActions.tsx
│   │   │   ├── frameworks/
│   │   │   │   ├── FrameworkSelector.tsx
│   │   │   │   ├── ScamperGuide.tsx
│   │   │   │   └── SixHatsGuide.tsx
│   │   │   ├── mindmap/
│   │   │   │   └── MindMapView.tsx
│   │   │   ├── templates/
│   │   │   │   ├── TemplatePicker.tsx
│   │   │   │   └── TemplateCard.tsx
│   │   │   ├── sidebar/
│   │   │   │   ├── Sidebar.tsx
│   │   │   │   ├── SessionList.tsx
│   │   │   │   └── SessionItem.tsx
│   │   │   ├── export/
│   │   │   │   └── ExportDialog.tsx
│   │   │   ├── auth/
│   │   │   │   ├── LoginForm.tsx
│   │   │   │   └── RegisterForm.tsx
│   │   │   └── layout/
│   │   │       ├── Header.tsx
│   │   │       ├── ModelSelector.tsx
│   │   │       └── UserMenu.tsx
│   │   │
│   │   ├── hooks/
│   │   │   ├── useChat.ts            # Chat state + SSE streaming
│   │   │   ├── useSession.ts         # Session CRUD
│   │   │   ├── useAuth.ts            # Auth state + login/logout
│   │   │   └── useModels.ts          # Available models list
│   │   │
│   │   ├── lib/
│   │   │   ├── api.ts                # Fetch wrapper for FastAPI backend
│   │   │   ├── constants.ts          # API URLs, app name, etc.
│   │   │   └── utils.ts              # Shared utilities
│   │   │
│   │   └── types/
│   │       └── index.ts              # TypeScript interfaces
│   │
│   ├── public/
│   │   └── ...
│   ├── next.config.ts
│   ├── tailwind.config.ts
│   ├── tsconfig.json
│   ├── components.json              # shadcn/ui config
│   └── package.json
│
├── PLAN.md                           # ← This file
├── README.md                         # Setup & run instructions
└── .env                              # Shared env vars (OpenRouter key, etc.)
```

---

## 10. Key Technical Decisions

### Why FastAPI + Next.js (decoupled)?

- **Separation of concerns** — Python handles all logic and AI; React handles all UI
- **Python AI ecosystem** — Better libraries for NLP, text processing, prompt engineering
- **FastAPI async** — Native async/await, perfect for streaming AI responses
- **Independent scaling** — Frontend and backend can evolve independently
- **API-first** — Clean REST API that could serve a mobile app or CLI later

### Why SSE over WebSockets?

- **Simpler** — No connection management, reconnection logic, or socket libraries
- **Unidirectional** — We only stream AI → client; user messages go via POST
- **HTTP native** — Works through proxies, CDNs, and standard middleware
- **FastAPI built-in** — `StreamingResponse` works out of the box

### Why SQLAlchemy + Alembic?

- **Python-native** — Feels natural with FastAPI
- **Alembic migrations** — Safe, versioned schema changes
- **SQLite zero-setup** — No database server to install or configure
- **Upgrade path** — Swap to Postgres with a connection string change

### Why React Flow for Mind Maps?

- **Purpose-built** — Designed for node-based interactive UIs
- **Auto-layout** — Dagre/ELK layout algorithms for clean tree rendering
- **Rich interactions** — Pan, zoom, drag, click, minimap built-in
- **React-native** — First-class React component integration

### Why OpenRouter over Ollama?

- **No GPU required** — Works on any machine with internet
- **Zero setup** — No model downloads (8GB+ files)
- **Free tier** — Genuinely free models, no credit card needed
- **Model variety** — Switch between providers without changing code
- **Auto-routing** — Built-in fallback and load balancing

---

## 11. User Flow

```
                    ┌────────────────┐
                    │  Open App      │
                    │  localhost:3000 │
                    └───────┬────────┘
                            │
                    ┌───────▼────────┐
                    │  Logged in?    │
                    └───┬────────┬───┘
                   No   │        │  Yes
                        │        │
               ┌────────▼──┐  ┌──▼──────────┐
               │  Login /   │  │  Dashboard  │
               │  Register  │  │  (Sessions) │
               └────────┬───┘  └──┬──────────┘
                        │         │
                        └────┬────┘
                             │
              ┌──────────────▼──────────────┐
              │        Start Session        │
              │                             │
              │  ┌─────────┐ ┌───────────┐  │
              │  │  Free   │ │  Choose   │  │
              │  │  Chat   │ │ Template  │  │
              │  └────┬────┘ └─────┬─────┘  │
              │       │            │         │
              │  ┌────┴────┐ ┌────┴──────┐  │
              │  │  Pick   │ │  Guided   │  │
              │  │Framework│ │  Setup    │  │
              │  └────┬────┘ └─────┬─────┘  │
              └───────┴────────────┴────────┘
                             │
                    ┌────────▼────────┐
                    │                 │
                    │   CHAT LOOP     │
                    │                 │
                    │  User describes │
                    │  topic / asks   │
                    │  for ideas      │
                    │       │         │
                    │  AI generates   │◄──────── Streaming SSE
                    │  ideas (stream) │
                    │       │         │
                    │  Ideas auto-    │
                    │  extracted to   │
                    │  Idea Cards     │
                    │                 │
                    └──┬──┬──┬──┬─────┘
                       │  │  │  │
            ┌──────────┘  │  │  └──────────┐
            │             │  │             │
     ┌──────▼─────┐  ┌───▼──▼───┐  ┌──────▼──────┐
     │  Refine    │  │  View    │  │   Export    │
     │            │  │  Mind    │  │             │
     │  • Expand  │  │  Map     │  │  • Markdown │
     │  • Combine │  │          │  │  • PDF      │
     │  • Challengel  │  (auto-  │  │  • JSON     │
     │  • Reframe │  │  generated│ │             │
     │            │  │  React   │  │             │
     │  (loops    │  │  Flow)   │  │             │
     │   back to  │  │          │  │             │
     │   chat)    │  │          │  │             │
     └────────────┘  └──────────┘  └─────────────┘
```

---

## 12. Tech Stack Summary

| Layer              | Technology                        | Version / Notes            |
| ------------------ | --------------------------------- | -------------------------- |
| **Runtime**        | Python                            | 3.11+                      |
| **Backend**        | FastAPI                           | 0.110+                     |
| **ORM**            | SQLAlchemy                        | 2.0+                       |
| **Migrations**     | Alembic                           | latest                     |
| **Auth**           | PyJWT + passlib[bcrypt]           | JWT httpOnly cookies       |
| **AI Client**      | openai (Python SDK)               | OpenAI-compatible for OR   |
| **Frontend**       | Next.js (App Router)              | 14+                        |
| **Language**       | TypeScript                        | 5+                         |
| **Styling**        | Tailwind CSS                      | 3.4+                       |
| **UI Components**  | shadcn/ui                         | latest                     |
| **Animations**     | Framer Motion                     | latest                     |
| **Visualization**  | React Flow                        | 11+                        |
| **PDF Export**     | html2pdf.js (frontend)            | latest                     |
| **Icons**          | Lucide React                      | latest                     |
| **State Mgmt**     | React hooks + Context             | No Redux needed            |
| **HTTP Client**    | httpx (backend), fetch (frontend) |                            |
| **Database**       | SQLite                            | 3                          |
| **Package Mgmt**   | pip/uv (Python), npm/pnpm (JS)   |                            |
| **AI Provider**    | OpenRouter (free tier)            | openrouter.ai              |

---

## 13. Implementation Order

> Each phase produces a working, testable increment.

| #  | Phase                          | Key Deliverables                                                 | Est. Effort |
| -- | ------------------------------ | ---------------------------------------------------------------- | ----------- |
| 1  | **Backend Scaffold**           | FastAPI app, SQLAlchemy models, Alembic, config, DB seed         | ~1 hr       |
| 2  | **Frontend Scaffold**          | Next.js + Tailwind + shadcn/ui + dark theme + layout shell       | ~45 min     |
| 3  | **Auth (Backend + Frontend)**  | Register, login, JWT cookies, protected routes, auth forms       | ~1.5 hrs    |
| 4  | **Core Chat + Streaming**      | OpenRouter integration, SSE streaming, chat UI, message save     | ~2.5 hrs    |
| 5  | **Sessions CRUD**              | Sidebar, session list, create/rename/delete, session switching   | ~1.5 hrs    |
| 6  | **Templates**                  | Template picker, seeded templates, guided setup flow             | ~1.5 hrs    |
| 7  | **Frameworks (SCAMPER + Hats)**| Framework selector, step-by-step UI, dynamic prompts             | ~2.5 hrs    |
| 8  | **Idea Extraction & Cards**    | Auto-extract ideas from AI output, idea board, card UI           | ~2 hrs      |
| 9  | **Idea Refinement**            | Expand, Combine, Challenge, Reframe — actions + prompt logic     | ~2 hrs      |
| 10 | **Mind Map Visualization**     | React Flow integration, AI-generated structure, auto-layout      | ~2.5 hrs    |
| 11 | **Export**                     | Markdown, PDF, JSON export from session data                     | ~1.5 hrs    |
| 12 | **Polish & QA**                | Animations, error states, loading states, responsive, edge cases | ~2 hrs      |

**Total estimated effort: ~20 hours**

---

## 14. Environment Variables

```env
# .env (root — shared)

# App
APP_NAME=IdeaForge                     # Temporary name — will change
APP_ENV=development

# Backend
BACKEND_PORT=3001
SECRET_KEY=your-secret-key-here        # For JWT signing
DATABASE_URL=sqlite:///./backend/app.db

# OpenRouter
OPENROUTER_API_KEY=sk-or-v1-...        # Free key from openrouter.ai/keys
OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
DEFAULT_MODEL=auto                      # 'auto' for smart selection

# Frontend
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_APP_NAME=IdeaForge         # Temporary name — will change
```

---

## 15. Future Considerations

> Not in scope for v1, but designed so they're easy to add later.

| Feature                        | Notes                                                        |
| ------------------------------ | ------------------------------------------------------------ |
| **Light mode / theme toggle**  | CSS variables are already set up for easy theming            |
| **Multi-language UI (i18n)**   | Use next-intl when needed; keep all strings in constants     |
| **Collaborative brainstorming**| WebSocket upgrade + room system; DB schema supports it       |
| **Ollama fallback**            | Add local model support as alternative to OpenRouter         |
| **Mobile app**                 | FastAPI backend is already API-first; build React Native app |
| **Cloud deployment**           | Dockerize both services; deploy to Vercel + Railway/Fly.io   |
| **Paid model support**         | OpenRouter paid models are same API; just unlock in settings |
| **Plugin system**              | Custom brainstorming frameworks as user-installable plugins  |
| **Voice input**                | Web Speech API for hands-free brainstorming                  |
| **Final branding**             | Name, logo, domain, color refinement — TBD                   |

---

> **📌 This plan is the single source of truth for the project.
> All implementation should follow the structure, patterns, and decisions
> documented here. Update this file if any decision changes.**
