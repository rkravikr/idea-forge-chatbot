# Spur User Guide

Detailed walkthrough for both **Spur Desktop (Windows)** and the **Spur Web Platform**.

---

## 1. First Launch & Setup

- **Windows Desktop App (`Spur`):**
  1. Download `Spur_<version>_x64-setup.exe`, `.msi`, or extract `Spur_<version>_x64_portable.zip` from [GitHub Releases](https://github.com/rkravikr/idea-forge-chatbot/releases).
  2. Create a local workspace account on first launch (stored locally in `%APPDATA%\Spur\spur.db`).
  3. Paste your free OpenRouter API key from [openrouter.ai/keys](https://openrouter.ai/keys) directly inside **Create your workspace** (or later in **Settings → Model Selection → OpenRouter API Key**).
  4. **Privacy & Security:** On Desktop, your key is stored in your **OS Credential Manager** (Windows Credential Locker) and encrypted on your local account. Never baked into public installers or shared externally.
- **Web Platform:**
  1. Drop an initial thought into the Landing composer (`/`) and pick a lens, or open `/register` / `/login`.
  2. Entering your OpenRouter API key during signup or in **Settings → Model Selection** encrypts it at rest (`AES-256-GCM`) on your workspace account so logging in on your **laptop, phone, or another browser** works automatically without re-entering the key.
  3. *Upstream note:* Free-tier model providers on OpenRouter may log or retain prompts according to their own policies.

---

## 2. Brainstorming Studio (`/chat` & `/chat/:sessionId`)

- **Collapsible Sidebar:** Switch between the `276px` full navigation rail (**New Conversation**, **Templates**, inline search / `Ctrl+K`, and **Recents**) and the `56px` compact mini-rail using the sidebar toggle button.
- **Auto-Naming & Session Controls:** Hover any session in **Recents** and click `...` to **Pin**, **Rename**, **Archive**, or **Delete**. New conversations and untitled templates automatically generate a concise **2–5 word** ChatGPT-style topic title after the opening exchange.
- **Thinking Modes & Guided Bars:** Click the **Thinking Mode** pill (`Freeform` by default) beside the Send button to switch between **Freeform**, **SCAMPER**, **Six Thinking Hats**, and **Idea Shower**. When using SCAMPER or Six Thinking Hats, use the interactive strip above the chat stream to jump perspectives.
- **Model & Fallback Indicators:** Enable **Show Model Badges on Messages** in Settings to inspect which free model generated each reply; an amber **Fallback** badge appears automatically if a rate-limited primary model handed off cleanly before streaming.
- **Idea Extraction:** Click **Extract Ideas** below any assistant message (or enable automatic extraction in Settings) to populate structured cards on the Idea Board.

---

## 3. Cognitive Lenses & Templates

| Lens / Mode | Purpose | How It Works Inside Spur |
| :--- | :--- | :--- |
| **Freeform** | Open-ended ideation | Balanced divergent concepts paired with Socratic follow-ups |
| **SCAMPER** | 7-step systematic transformation | Interactive `S` (Substitute) → `C` (Combine) → `A` (Adapt) → `M` (Modify) → `P` (Put to Other Use) → `E` (Eliminate) → `R` (Reverse) lens bar |
| **Six Thinking Hats** | Multi-perspective evaluation | Switch `White` (Facts) · `Red` (Gut) · `Black` (Risks) · `Yellow` (Upside) · `Green` (Lateral) · `Blue` (Synthesis) with per-hat temperature tuning |
| **Idea Shower** | Rapid burst divergence | High-temperature (`1.0`) lateral burst of 8–12 distinct ideas |
| **7 Built-in Templates** | Guided multi-step sessions | **Product Ideas**, **Content & Blog Ideas**, **Startup Ideas**, **Problem Solving**, **Creative Writing Prompts**, **Marketing Campaigns**, **Feature Brainstorm** + Custom Template Builder |

Open **Templates** from the sidebar or composer, filter by category, optionally enter a topic, or click **+ Create Custom** to author reusable system prompt workflows.

---

## 4. Idea Board (`/ideas/:sessionId`)

- Switch to **Ideas** in the session top bar to switch between **Kanban Board** (`Raw` → `Refined` → `Actionable` → `Archived`) and **Grid** view.
- Rate priority (`1–5` stars), edit titles/descriptions/categories/tags, filter by status or search query, and trigger one-click AI refinements directly from any card:
  - **Expand:** Fleshes out mechanics, target persona, MVP steps, and milestones.
  - **Challenge:** Stress-tests blind spots, adoption risks, and hardest questions.
  - **Combine:** Merges 2+ selected cards into one hybrid concept.
  - **Reframe:** Shifts target audience, business model, or core metaphor.
- Each refinement appends the analysis to Chat and creates a non-destructive child card (`parent_idea_id`) linked back to its parent.

---

## 5. Spatial Mind Map (`/mindmap/:sessionId`)

- Switch to **Mind Map** to explore extracted ideas and refinement lineage in an interactive `@xyflow/react` graph.
- Toggle between **Tree** (hierarchical) and **Radial** (360°) layouts, inspect/edit any node in the side drawer, follow animated dashed parent → child edges, or click **AI Organize** to cluster ideas into clean thematic branches.

---

## 6. Settings, Profile & In-App Updates (`/settings`)

Click your **Avatar / Name** at the bottom-left of the sidebar to open Account & Settings:
- **Personalization:** Toggle **Daylight Minimal** / **Matte Obsidian**, **Auto-extract Ideas from Chat**, and **Show Model Badges on Messages**.
- **Model Selection:** Pick `Auto-Select (Best Free)` or any verified `$0` model, refresh live catalog pricing, and save/remove your local **OpenRouter API Key**.
- **Profile:** Update your **Display Name** and upload/crop (`256×256`) a **Profile Picture** (`PNG`, `JPG`, `WebP`, `GIF`).
- **Archived Chats:** Restore or permanently delete archived sessions.
- **Shortcuts & System:** Verify backend health (`GET /api/health`) and run signed desktop updates (**Check for Updates → Download & Install → Restart Now**).

---

## 7. Exporting Artifacts & Keyboard Shortcuts

- Click **Export** in the top-right session bar to preview and download **Markdown (`.md`)**, **JSON (`.json`)**, or **PDF (`.pdf`)** snapshots.

| Shortcut | Action |
| :--- | :--- |
| `Ctrl + K` / `Cmd + K` | Open **Quick Jump Command Palette** |
| `Enter` | Send prompt in Chat *(or launch quick draft from Landing)* |
| `Shift + Enter` | Insert newline inside prompt composer |
| `Escape` | Close active modal, dropdown, palette, or search |
