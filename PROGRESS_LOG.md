# Project Progress & Engineering Log

> **Working Project Name:** `IdeaForge` *(temporary placeholder — final branding TBD)*  
> **Workspace:** `e:\Projects\chatbot`  
> **Git Repository:** `https://github.com/rkravikr/idea-forge-chatbot.git` *(push after every verified phase)*  
> **Architecture Plan:** [PLAN.md](PLAN.md)  
> **Purpose:** Living record of all changes, architectural decisions, issues resolved, and verified test evidence across every implementation phase, maintained for final project reporting.

---

## Phase Tracker

| #  | Phase                           | Status      | Date       | Verification Verdict |
| -- | ------------------------------- | ----------- | ---------- | -------------------- |
| 0  | Planning & Architecture         | Completed   | 2026-11-30 | Approved             |
| 1  | Backend Scaffold                | Completed   | 2026-11-30 | `PASS` (12/12 tests) |
| 2  | Frontend Scaffold               | Completed   | 2026-11-30 | `PASS` (4/4 tests + build) |
| 3  | Auth (Backend + Frontend)       | Completed   | 2026-11-30 | `PASS` (25/25 backend + 8/8 frontend + build) |
| 4  | Core Chat + Streaming           | Completed   | 2026-11-30 | `PASS` (53/53 backend + 12/12 frontend + live OpenRouter SSE) |
| 5  | Sessions CRUD                   | Completed   | 2026-11-30 | `PASS` (57/57 backend + 14/14 frontend + build) |
| 6  | Templates                       | Completed   | 2026-11-30 | `PASS` (62/62 backend + 17/17 frontend + build) |
| 7  | Frameworks (SCAMPER + Six Hats) | Completed   | 2026-11-30 | `PASS` (67/67 backend + 22/22 frontend + build) |
| 8  | Idea Extraction & Cards         | Completed   | 2026-11-30 | `PASS` (72/72 backend + 25/25 frontend + build) |
| 9  | Idea Refinement                 | Completed   | 2026-11-30 | `PASS` (75/75 backend + 28/28 frontend + build) |
| 10 | Mind Map Visualization          | Completed   | 2026-11-30 | `PASS` (78/78 backend + 30/30 frontend + build) |
| 11 | Export                          | Completed   | 2026-11-30 | `PASS` (80/80 backend + 33/33 frontend + build) |
| 12 | Polish & QA                     | Completed   | 2026-11-30 | `PASS` (82/82 backend + 36/36 frontend + build + E2E) |

---

## Phase 0 — Planning & Architecture (2026-11-30)

### Summary
Established full system architecture, database schema, AI provider strategy, UI/UX direction, API contract, and phased execution workflow before writing application code.

### Key Decisions Locked
- **Frontend:** Next.js 14+ (App Router, TypeScript), Tailwind CSS, shadcn/ui, Framer Motion, React Flow (auto-generated mind maps).
- **Backend:** Decoupled FastAPI (Python 3.12) API server on port `3001`, communicating via REST + Server-Sent Events (SSE).
- **AI Provider:** OpenRouter free-tier models with a tiered auto-select strategy (`deepseek/deepseek-r1:free`, `google/gemma-4-31b-it:free`, `nvidia/nemotron-3-ultra:free`, `meta-llama/llama-4-*:free`, `nvidia/nemotron-3.5-super-vl:free`, fallback `openrouter/free`).
- **Database & Migrations:** SQLite via SQLAlchemy 2 + Alembic.
- **Authentication:** JWT stored in `httpOnly` cookies.
- **UI Aesthetic:** Dark-only sleek minimal theme (Linear/Vercel/Raycast inspired), charcoal surfaces (`#09090b`–`#27272a`), violet accent (`#8b5cf6`), sharp corners, subtle glow effects.
- **Scope & Constraints:** Local-only v1, English-only v1, monorepo layout (`/backend` + `/frontend`), centralized temporary branding (`IdeaForge`).
- **Process Discipline:** Execute one phase at a time with Gravitas verification gates and maintain this log after every phase.

### Files Created
- `PLAN.md` — Complete 15-section architecture and implementation roadmap.

---

## Phase 1 — Backend Scaffold (2026-11-30)

### Summary
Scaffolded the Python/FastAPI backend in `backend/`, set up centralized configuration and SQLite/SQLAlchemy engine, implemented all 5 core ORM models, generated and applied the initial Alembic migration, created an idempotent built-in template seeder, and verified everything with Ruff, Alembic, live FastAPI/SQLite checks, and Pytest via Gravitas.

### Gravitas Policy Record
```json
{
  "planning": "compact",
  "context_depth": "dependency",
  "verification_depth": "impact",
  "delegation": "none",
  "reason_codes": ["multiple-files", "schema-definition", "project-scaffold"]
}
```

### Files Created & Modified

#### 1. Root Workspace Configuration
- `.gitignore` *(created)* — Excludes `.venv/`, Python caches, `node_modules/`, `.next/`, `.env*`, `*.db`, and `.gravitas/`.
- `.env.example` *(created)* — Documented environment template (`APP_NAME`, `BACKEND_PORT`, `SECRET_KEY`, `DATABASE_URL`, `CORS_ORIGINS`, `OPENROUTER_*`, `NEXT_PUBLIC_*`).
- `.env` *(created, gitignored)* — Local development environment configuration using temporary `APP_NAME=IdeaForge`.

#### 2. Backend Packaging & Environment
- `backend/requirements.txt` *(created)* — Core and dev dependencies (`fastapi`, `uvicorn[standard]`, `sqlalchemy`, `alembic`, `pydantic`, `pydantic-settings`, `openai`, `httpx`, `pyjwt`, `bcrypt`, `python-dotenv`, `pytest`, `ruff`).
- `backend/pyproject.toml` *(created, then modified)* — Project metadata, Pytest config (`testpaths = ["tests"]`, `pythonpath = ["."]`), and Ruff lint config (`line-length = 100`, `target-version = "py312"`, `extend-exclude = ["alembic/versions"]`, rules `E`, `F`, `I`, `UP`, `B`).
- `backend/.venv/` *(created, gitignored)* — Python 3.12.10 virtual environment provisioned via `uv`, with 41 packages installed (`fastapi==0.165.0`, `sqlalchemy==2.1.9`, `alembic==1.20.1`, `pydantic==2.14.4`, `pytest==8.4.2`, `ruff==0.17.6`, `bcrypt==4.3.0`, `pyjwt==2.15.1`, `openai==1.109.1`, `httpx==0.29.0`, etc.).

#### 3. Application Core, Config & Health API
- `backend/app/__init__.py` *(created)* — App package marker.
- `backend/app/config.py` *(created)* — `Settings(BaseSettings)` + `get_settings()` loading root/backend `.env` files, centralizing `APP_NAME`, and implementing `resolved_database_url` to anchor relative `sqlite:///./...` paths to the monorepo root (`e:\Projects\chatbot`).
- `backend/app/database.py` *(created)* — `Base(DeclarativeBase)`, `create_db_engine()` with SQLite `PRAGMA foreign_keys=ON` connection listener, `SessionLocal`, `get_db()`, and `check_db_connection()`.
- `backend/app/schemas/__init__.py` *(created)* — `HealthResponse` Pydantic schema.
- `backend/app/routers/__init__.py` *(created)* — Routers package marker.
- `backend/app/routers/health.py` *(created, then modified)* — `GET /health` and `GET /api/health` returning app metadata and database readiness (`200` when connected, `503` when degraded).
- `backend/app/main.py` *(created, then lint-formatted)* — `create_app()` factory, lifespan logger, `CORSMiddleware` using `settings.CORS_ORIGINS`, root `/` metadata route, and `health_router` registration.
- `backend/app/services/__init__.py`, `backend/app/prompts/__init__.py`, `backend/app/utils/__init__.py` *(created)* — Package scaffolding matching `PLAN.md` layout.

#### 4. SQLAlchemy ORM Models
- `backend/app/models/mixins.py` *(created, then lint-formatted)* — Shared `utc_now()`, `str_enum()`, `UUIDPrimaryKeyMixin`, `CreatedAtMixin`, and `TimestampMixin`.
- `backend/app/models/user.py` *(created)* — `User` (`users` table: `id`, `name`, `email` unique/indexed, `password_hash`, `settings` JSON, timestamps).
- `backend/app/models/template.py` *(created)* — `Template` (`templates` table: `id`, `name` unique, `description`, `category`, `system_prompt`, `steps` JSON, `is_built_in`, `created_at`).
- `backend/app/models/session.py` *(created, then lint-formatted)* — `BrainstormSession` (`sessions` table: `id`, `user_id` FK cascade, `title`, `framework` enum, `template_id` FK set-null, `status` enum, `model`, `settings` JSON, timestamps).
- `backend/app/models/message.py` *(created, then lint-formatted)* — `Message` (`messages` table: `id`, `session_id` FK cascade, `role` enum, `content`, `extra_metadata` mapped to DB column `"metadata"`, `order_index`, `created_at`).
- `backend/app/models/idea.py` *(created, then lint-formatted)* — `Idea` (`ideas` table: `id`, `session_id` FK cascade, `message_id` FK set-null, `title`, `description`, `category`, `tags` JSON, `priority` check constraint `1..5`, `status` enum, self-referential `parent_idea_id` FK set-null, timestamps).
- `backend/app/models/__init__.py` *(created)* — Central export of `Base`, models, and enums for Alembic and app consumers.

#### 5. Alembic Migrations & Database Seeding
- `backend/alembic.ini` *(created)* — Alembic configuration.
- `backend/alembic/env.py` *(created, then lint-formatted)* — Configured Alembic with `settings.resolved_database_url`, `Base.metadata`, and `render_as_batch=True` for SQLite compatibility.
- `backend/alembic/script.py.mako` *(created)* — Migration template.
- `backend/alembic/versions/73836d63a245_initial_schema.py` *(generated)* — Initial schema migration creating `templates`, `users`, `sessions`, `messages`, `ideas`, indexes, foreign keys, and check constraints.
- `backend/seed.py` *(created, then modified)* — `BUILT_IN_TEMPLATES` and idempotent `seed_templates()` inserting 7 built-in templates (`Product Ideas`, `Content & Blog Ideas`, `Startup Ideas`, `Problem Solving`, `Creative Writing Prompts`, `Marketing Campaigns`, `Feature Brainstorm`).
- `backend/app.db` *(generated, gitignored)* — Local SQLite database migrated to head (`73836d63a245`) and seeded with 7 built-in templates.

#### 6. Automated Tests
- `backend/tests/__init__.py` *(created)* — Test package marker.
- `backend/tests/conftest.py` *(created, then lint-formatted)* — Isolated in-memory SQLite `StaticPool` fixture with foreign key enforcement and FastAPI `TestClient` `get_db` override.
- `backend/tests/test_config.py` *(created)* — Verifies relative SQLite path anchoring, `:memory:` preservation, and centralized `APP_NAME` default.
- `backend/tests/test_health.py` *(created)* — Verifies `/`, `/health`, `/api/health`, and CORS preflight headers.
- `backend/tests/test_models.py` *(created)* — Verifies all 5 tables, `messages.metadata` column mapping, full ORM relationships, SQLite foreign key enforcement, and `ideas.priority` range constraint (`1..5`).
- `backend/tests/test_seed.py` *(created)* — Verifies all 7 built-in templates seed cleanly and `seed_templates()` is idempotent on repeat runs.

### Technical Decisions & Issues Resolved
1. **`bcrypt` instead of `passlib[bcrypt]`:** Chosen in `requirements.txt` because `passlib` 1.7.4 has known compatibility issues with `bcrypt >= 4.1` on Python 3.12+.
2. **Relative SQLite Path Resolution:** `Settings.resolved_database_url` anchors relative `sqlite:///./...` URLs to the monorepo root so commands run from either root or `backend/` target the same `backend/app.db`.
3. **Reserved SQLAlchemy `metadata` Name:** Mapped `Message.extra_metadata` explicitly to DB column `"metadata"` to satisfy `PLAN.md` without conflicting with `DeclarativeBase.metadata`.
4. **Ruff `extend-exclude` Fix:** Initial `exclude = ["alembic/versions"]` in `pyproject.toml` replaced Ruff's default exclusions and caused `.venv` to be scanned; switched to `extend-exclude = ["alembic/versions"]`.
5. **FastAPI `B008` Lint Fix:** Updated `health_check` dependency injection to `Annotated[Session, Depends(get_db)]` to avoid calling `Depends()` in function defaults.
6. **Windows `verify.py` Path Handling:** Gravitas `verify.py` uses `shlex.split(cmd)` which treats backslashes as escapes; verified using forward slashes (`.venv/Scripts/python.exe`).

### Verification Evidence (Executed After Final Edit)
- **Lint (`ruff check .`):** `All checks passed!` (exit code `0`)
- **Alembic Head & Drift (`alembic current` & `alembic check`):**
  - `73836d63a245 (head)`
  - `No new upgrade operations detected.`
- **Seeding Idempotency (`python seed.py`):**
  - First run: `Seed complete: 7 inserted, 0 skipped (total built-in: 7).`
  - Second run: `Seed complete: 0 inserted, 7 skipped (total built-in: 7).`
  - Post-edit re-run: `Seed complete: 0 inserted, 7 skipped (total built-in: 7).`
- **Live SQLite + FastAPI Check (`app.main:app` against `backend/app.db`):**
  - `SQLite tables: ['alembic_version', 'ideas', 'messages', 'sessions', 'templates', 'users']`
  - `Seeded templates: 7`
  - `Live app /api/health: 200 {'status': 'ok', 'app': 'IdeaForge', 'environment': 'development', 'database': 'connected'}`
- **Gravitas Test Runner (`verify.py --lang python --cmd ".venv/Scripts/python.exe -m pytest -v"`):**
  - `12 passed, 1 warning in 0.22s` (tests across `test_config.py`, `test_health.py`, `test_models.py`, `test_seed.py`)
  - `VERDICT: PASS`


---

## Phase 2 — Frontend Scaffold (2026-11-30)

### Summary
Scaffolded the Next.js 16 App Router + TypeScript + Tailwind CSS v4 frontend in `frontend/`, initialized `shadcn/ui` (`radix-nova` preset) with 14 core primitives, configured the dark-only sleek Linear/Vercel-inspired design system with `#8b5cf6` violet accents, built the responsive dashboard shell (`Header`, `Sidebar`, mobile `Sheet` drawer, `ModelSelector`, `UserMenu`, `BackendStatusBadge`), wired typed API helpers and route skeletons across all planned views, and verified typechecking, linting, production build, Vitest unit tests, and live FastAPI + Next.js HTTP routes.

### Gravitas Policy Record
```json
{
  "planning": "compact",
  "context_depth": "dependency",
  "verification_depth": "impact",
  "delegation": "none",
  "reason_codes": ["multiple-files", "frontend-scaffold", "design-system"]
}
```

### Files Created & Modified

#### 1. Next.js, Env, Tooling & Test Configuration
- `frontend/` *(scaffolded via `create-next-app@latest`)* — Next.js `16.4.6`, React `19.3.0`, TypeScript `5`, Tailwind CSS `4.3.3` + `@tailwindcss/turbopack`, ESLint `9`.
- `frontend/package.json` *(modified)* — Added `lucide-react`, `framer-motion`, `clsx`, `tailwind-merge`, `class-variance-authority`, `tw-animate-css`, `radix-ui`, `shadcn`, `vitest`, `@types/node@^24`; added `typecheck` and `test` npm scripts.
- `frontend/next.config.ts` *(modified)* — Configured Turbopack CSS rules and `readRootEnvDefaults()` fallback reading `NEXT_PUBLIC_*` defaults from root `.env` (centralized `IdeaForge` working name + `http://localhost:3001`).
- `frontend/.env.example` & `frontend/.env.local` *(created; `.env.local` gitignored)* — Next.js environment variables (`NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_APP_NAME`).
- `frontend/vitest.config.mts` *(created)* — Native ESM Vitest configuration with `@/*` path alias.
- `frontend/components.json` *(generated by `shadcn init`)* — `radix-nova` style, Lucide icon library, neutral CSS variables.

#### 2. Design System & Root Layout
- `frontend/src/app/globals.css` *(modified)* — Dark-only palette (`#09090b`, `#111114`, `#18181b`, `#1c1c1f`, `#27272a`, `#2a2a2e` borders, `#8b5cf6` primary violet), sharp `4px`–`6px` corners, `.studio-surface`, `.studio-header-wash`, `.glow-violet`, and fixed `--font-sans` mapping to `--font-geist-sans`.
- `frontend/src/app/layout.tsx` *(modified)* — Applied `dark` root class, Geist Sans/Mono variables, centralized `APP_NAME` metadata template, and `TooltipProvider`.
- `frontend/src/lib/utils.ts` *(generated)* — `cn()` class merge helper.

#### 3. Shared Types, Constants & API Client
- `frontend/src/types/index.ts` *(created)* — TypeScript domain interfaces matching backend schema (`HealthStatus`, `User`, `Template`, `TemplateStep`, `BrainstormSession`, `Message`, `Idea`, and enums `FrameworkType`, `SessionStatus`, `MessageRole`, `IdeaStatus`).
- `frontend/src/lib/constants.ts` *(created)* — Centralized `APP_NAME` (temporary placeholder), `APP_DESCRIPTION`, `API_BASE_URL`, `CURATED_FREE_MODELS`, `FRAMEWORK_ITEMS`, and `TEMPLATE_PREVIEW_NAMES`.
- `frontend/src/lib/api.ts` *(created)* — `ApiError`, `buildApiUrl()`, `apiFetch<T>()` (configured with `credentials: "include"` for Phase 3 cookies), and `getHealth()`.

#### 4. `shadcn/ui` Primitives (`frontend/src/components/ui/`)
- Generated 14 components: `avatar.tsx`, `badge.tsx`, `button.tsx`, `card.tsx`, `dialog.tsx`, `dropdown-menu.tsx`, `input.tsx`, `scroll-area.tsx`, `select.tsx`, `separator.tsx`, `sheet.tsx`, `tabs.tsx`, `textarea.tsx`, `tooltip.tsx`.

#### 5. Layout Shell & Shared UI Components
- `frontend/src/components/layout/BackendStatusBadge.tsx` *(created)* — Live `/api/health` badge (`API Ready` / `Checking API` / `API Offline`) with backend URL & DB tooltip.
- `frontend/src/components/layout/ModelSelector.tsx` *(created)* — Curated OpenRouter free-tier model selector dropdown (`auto` default + tier badges).
- `frontend/src/components/layout/UserMenu.tsx` *(created)* — User avatar dropdown linking to `/settings`, `/login`, and `/register`.
- `frontend/src/components/layout/Header.tsx` *(created)* — Sticky top bar with mobile drawer toggle, centralized branding + `Temp Name` badge, status badge, model selector, settings button, and user menu.
- `frontend/src/components/sidebar/Sidebar.tsx` *(created)* — Shared `SidebarContent` used by both `260px` desktop sidebar and mobile `Sheet` drawer (`+ New Session`, Workspace nav, Recent Sessions placeholder, Templates list, Frameworks list).
- `frontend/src/components/layout/DashboardShell.tsx` *(created)* — Responsive dashboard shell with Framer Motion route transition.
- `frontend/src/components/layout/SessionWorkspaceBar.tsx` *(created)* — Shared session header and `Chat` / `Ideas` / `Mind Map` view switcher + Export preview button.
- `frontend/src/components/auth/AuthCardForm.tsx` *(created)* — Shared dark auth card shell supporting `login` and `register` modes (ready for Phase 3 wiring).

#### 6. App Router Pages & Unit Tests
- `frontend/src/app/page.tsx` *(modified)* — Redirects `/` → `/chat`.
- `frontend/src/app/(dashboard)/layout.tsx` *(created)* — Wraps dashboard pages in `DashboardShell`.
- `frontend/src/app/(dashboard)/chat/page.tsx` *(created)* — New session welcome studio with starter topic cards, framework badges, preview link, and composer shell.
- `frontend/src/app/(dashboard)/chat/[sessionId]/page.tsx` *(created)* — Session chat layout shell (`await params` for Next.js 16 async params), message bubble preview, refinement action chips, and composer.
- `frontend/src/app/(dashboard)/ideas/[sessionId]/page.tsx` *(created)* — Idea board skeleton (`Raw Ideas`, `Refined`, `Actionable` columns).
- `frontend/src/app/(dashboard)/mindmap/[sessionId]/page.tsx` *(created)* — Mind map canvas skeleton with radial grid backdrop and node preview.
- `frontend/src/app/(dashboard)/settings/page.tsx` *(created)* — Settings page showing centralized temporary branding info, live backend health check, design system color tokens, and curated free-model pool.
- `frontend/src/app/(auth)/layout.tsx`, `login/page.tsx`, `register/page.tsx` *(created)* — Auth route skeletons.
- `frontend/src/lib/__tests__/api.test.ts` *(created)* — Unit tests for `constants.ts`, `buildApiUrl()`, `getHealth()`, and `ApiError` handling.

### Technical Decisions & Issues Resolved
1. **Vitest + `@types/node` Peer Conflict:** `create-next-app` installed `@types/node@^20`, which conflicted with `vitest@5.1.2` (`^22 || >=24`). Upgraded `@types/node@^24` to match the installed Node `v24.22.0` runtime cleanly.
2. **Next.js `cacheComponents` Disabled for Dynamic Studio:** `create-next-app` enabled `cacheComponents: true` / `partialPrefetching: true` in `next.config.ts`; removed these experimental flags because an authenticated AI chat dashboard is dynamic by default.
3. **Geist Font Variable Alignment:** Updated `globals.css` `--font-sans` to reference `--font-geist-sans` emitted by `next/font/google` in `layout.tsx`.
4. **Vitest Native Config Loader Warning:** Renamed `vitest.config.ts` → `vitest.config.mts` so Vitest runs cleanly in native ESM with zero warnings.
5. **Root `.env` Propagation:** Added `readRootEnvDefaults()` in `next.config.ts` alongside `frontend/.env.local` so changing `NEXT_PUBLIC_APP_NAME` in the monorepo `.env` propagates automatically.

### Verification Evidence (Executed After Final Code Edit)
- **TypeScript (`npm.cmd run typecheck`):** Passed with exit code `0` (`tsc --noEmit`).
- **ESLint (`npm.cmd run lint`):** Passed with exit code `0` (`eslint`).
- **Gravitas Test Runner (`verify.py --lang typescript --cmd "npm.cmd test"`):**
  - `1 passed (1)`, `4 passed (4)` in `src/lib/__tests__/api.test.ts` (zero warnings)
  - `VERDICT: PASS`
- **Production Build (`npm run build`):**
  - Compiled successfully in `25.8s`; TypeScript finished in `13.8s`; generated 8/8 pages (`/`, `/_not-found`, `/chat`, `/chat/[sessionId]`, `/ideas/[sessionId]`, `/login`, `/mindmap/[sessionId]`, `/register`, `/settings`).
- **Live Full-Stack Smoke Check (Uvicorn `:3001` + Next.js `:3000`):**
  - `Backend /api/health: 200 CORS=http://localhost:3000 Body={"status":"ok","app":"IdeaForge","environment":"development","database":"connected"}`
  - `Frontend /: 307 -> /chat`
  - `200` on `/chat`, `/chat/demo-session`, `/ideas/demo-session`, `/mindmap/demo-session`, `/settings`, `/login`, `/register`.


---

## Plan Addendum — Free-Only Model Guardrail (2026-11-30)

- Updated `PLAN.md` Section 3 (`### Strict Free-Only Model Enforcement (Hard Rule)`) to confirm `OPENROUTER_BASE_URL=https://openrouter.ai/api/v1` and codify the 4-layer zero-paid-model policy to be enforced in Phase 4 (`:free` / `openrouter/free` allowlist, live `$0` pricing filter on `/api/v1/models`, free-only fallbacks, and automated rejection tests).

---

## Phase 3 — Auth (Backend + Frontend) (2026-11-30)

### Summary
Implemented full-stack JWT authentication using `httpOnly` cookies (`POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`) on the FastAPI backend and wired interactive registration, sign-in, session hydration, route protection, live `UserMenu`, and Settings `AccountCard` on the Next.js frontend. Verified security boundaries, adversarial token cases, full test suites, build, and live cookie flow end-to-end.

### Gravitas Policy Record
```json
{
  "planning": "deep",
  "context_depth": "dependency",
  "verification_depth": "suite",
  "delegation": "none",
  "reason_codes": ["auth-security", "multiple-files", "full-stack"]
}
```

### Files Created & Modified

#### 1. Backend Auth (`backend/`)
- `backend/app/config.py` *(modified)* — Added `JWT_ALGORITHM` (`HS256`), `ACCESS_TOKEN_EXPIRE_MINUTES` (7 days), `AUTH_COOKIE_NAME` (`access_token`), `AUTH_COOKIE_SAMESITE` (`lax`), `AUTH_COOKIE_SECURE`, and `cookie_secure` property (enforcing `Secure` in production).
- `backend/app/schemas/auth.py` *(created)* & `backend/app/schemas/__init__.py` *(modified)* — Added `RegisterRequest`, `LoginRequest`, `UserPublic`, `AuthResponse`, and `MessageResponse` with email normalization/regex validation and password length/72-byte bcrypt boundary validation.
- `backend/app/services/auth_service.py` *(created)* — Implemented `hash_password()` / `verify_password()` (`bcrypt`), `create_access_token()` / `decode_access_token()` (`PyJWT` with explicit algorithm + required claims), `register_user()` (case-insensitive duplicate check), and `authenticate_user()` (constant-time bcrypt + dummy hash timing guard).
- `backend/app/utils/dependencies.py` *(created)* — Implemented `_extract_token()` (cookie-first with `Authorization: Bearer` fallback) and `get_current_user()` FastAPI dependency.
- `backend/app/routers/auth.py` *(created)* & `backend/app/main.py` *(modified)* — Implemented `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, and `/api/auth/me` with `httpOnly` cookie management and mounted `auth_router`.
- `backend/tests/test_auth.py` *(created)* — Added 13 test cases (including parameterized boundary inputs) covering cookie flags, password hiding, duplicate email `409`, uniform `401` anti-enumeration, malformed/wrong-signature/expired/wrong-type/`alg=none`/deleted-user tokens, and Bearer fallback.

#### 2. Frontend Auth (`frontend/`)
- `frontend/src/types/index.ts` *(modified)* — Added `RegisterPayload`, `LoginPayload`, `AuthResponse`, and `MessageResponse`.
- `frontend/src/lib/api.ts` *(modified)* — Added `extractErrorMessage()` (handling FastAPI `422` error arrays cleanly) and `registerUser()`, `loginUser()`, `logoutUser()`, `getCurrentUser()`.
- `frontend/src/lib/utils.ts` *(modified)* — Added shared `getInitials(name)` helper.
- `frontend/src/components/auth/AuthProvider.tsx` *(created)* & `frontend/src/hooks/useAuth.ts` *(created)* — React context and `useAuth()` hook hydrating session via `GET /api/auth/me` on mount and exposing `login()`, `register()`, `logout()`, and `refreshUser()`.
- `frontend/src/components/auth/AuthCardForm.tsx` *(modified)*, `LoginForm.tsx` *(created)*, `RegisterForm.tsx` *(created)*, `src/app/(auth)/login/page.tsx` *(modified)*, `src/app/(auth)/register/page.tsx` *(modified)* — Interactive auth forms with client-side validation, error alerts, loading spinners, and automatic `/chat` redirect when authenticated.
- `frontend/src/app/layout.tsx` *(modified)* — Wrapped application in `<AuthProvider>`.
- `frontend/src/components/layout/DashboardShell.tsx` *(modified)* — Protected dashboard routes: shows loading screen while checking `/api/auth/me` and redirects unauthenticated visitors to `/login`.
- `frontend/src/components/layout/UserMenu.tsx` *(modified)* — Displays signed-in user's name, email, initials avatar, and live `Sign out` action.
- `frontend/src/components/settings/AccountCard.tsx` *(created)* & `frontend/src/app/(dashboard)/settings/page.tsx` *(modified)* — Added authenticated account profile card and sign-out action in Settings.
- `frontend/src/lib/__tests__/auth.test.ts` *(created)* — Added unit tests for auth API helpers, FastAPI `422` validation array parsing, and `getInitials()`.

### Technical Decisions & Issues Resolved
1. **`bcrypt` 72-Byte Guard:** Added explicit UTF-8 byte-length validation (`<= 72` bytes) in `RegisterRequest` so oversized or multi-byte passwords return `422` cleanly rather than raising `bcrypt` runtime `ValueError`.
2. **Algorithm Pinning & Claims Enforcement:** `decode_access_token` explicitly requires `["sub", "exp", "type"]`, restricts `algorithms=[settings.JWT_ALGORITHM]`, and checks `type == "access"` to reject `alg=none` and wrong-type tokens.
3. **Anti-Enumeration & Uniform Timing:** `authenticate_user()` executes a dummy `bcrypt.checkpw()` when an email does not exist and returns identical `401` detail strings for unknown emails and wrong passwords.
4. **React 19 `set-state-in-effect` Lint Fix:** Calling an async helper wrapping `setState` directly in `useEffect` triggered ESLint's `react-hooks/set-state-in-effect`; resolved in `AuthProvider.tsx` using a promise chain with an `active` cleanup flag.
5. **FastAPI `422` Array Parsing:** Updated `apiFetch` in `frontend/src/lib/api.ts` to extract readable messages from FastAPI validation error arrays (`detail[0].msg`).

### Verification Evidence (Executed After Final Edit)
- **Backend Lint (`ruff check .`):** `All checks passed!` (exit code `0`)
- **Backend Migrations (`alembic check`):** `No new upgrade operations detected.`
- **Backend Gravitas Runner (`verify.py --lang python --cmd ".venv/Scripts/python.exe -m pytest -v"`):**
  - `25 passed, 2 warnings in 3.51s` (13 new auth tests + 12 Phase 1 tests; 2 benign test-library warnings: Starlette `httpx` deprecation + intentional short test key `"wrong-secret-key"` in tampered-JWT test)
  - `VERDICT: PASS`
- **Frontend TypeScript (`npm.cmd run typecheck`):** Passed (exit code `0`)
- **Frontend ESLint (`npm.cmd run lint`):** Passed (exit code `0`)
- **Frontend Gravitas Runner (`verify.py --lang typescript --cmd "npm.cmd test"`):**
  - `2 passed (2)` files, `8 passed (8)` tests (`api.test.ts` + `auth.test.ts`)
  - `VERDICT: PASS`
- **Frontend Production Build (`npm.cmd run build`):**
  - Compiled in `3.3s`, TypeScript in `4.3s`, generated 8/8 pages cleanly.
- **Live Full-Stack Cookie Smoke Test (Uvicorn `:3001` + Next.js `:3000`):**
  - Frontend `/login`, `/register`, `/chat`, `/settings` all returned `200`.
  - Live `POST /api/auth/register` (`201`) → `GET /api/auth/me` (`200` with `httpOnly` cookie) → `POST /api/auth/logout` (`200`) → `GET /api/auth/me` (`401`) → `POST /api/auth/login` (`200`), followed by cleanup of the smoke-test user row from `backend/app.db`.


---

## Phase 4 — Core Chat + Streaming (2026-11-30)

### Summary
Implemented live OpenRouter free-only AI integration, SSE chat streaming (`POST /api/chat/stream`), persisted session message history (`GET /api/sessions/{session_id}/messages`), live free-model discovery/status (`GET /api/models`, `GET /api/models/status`), and the interactive Next.js streaming chat interface (`ChatWorkspace`, `ChatArea`, `MessageBubble`, `ChatInput`, `StreamingIndicator`, `ModelProvider`, `useChat`, `useModels`, `OpenRouterModelsCard`). Verified all 53 backend tests, 12 frontend tests, production build, and live OpenRouter SSE streaming end-to-end.

### Gravitas Policy Record
```json
{
  "planning": "deep",
  "context_depth": "dependency",
  "verification_depth": "suite",
  "delegation": "none",
  "reason_codes": ["external-ai-api", "streaming-sse", "free-only-guardrail", "multiple-files"]
}
```

### Files Created & Modified

#### 1. Backend AI Guardrail, Prompts & Streaming (`backend/`)
- `backend/app/config.py` *(modified)* — Added `OPENROUTER_MODELS_CACHE_TTL_SECONDS` (`300`) and `OPENROUTER_TIMEOUT_SECONDS` (`60.0`).
- `backend/app/schemas/model.py` *(created)*, `backend/app/schemas/chat.py` *(created)*, `backend/app/schemas/__init__.py` *(modified)* — Added `FreeModelInfo`, `ModelsListResponse`, `OpenRouterStatusResponse`, `ChatStreamRequest`, `MessagePublic` (aliasing `extra_metadata` → `metadata`), and `SessionMessagesResponse`.
- `backend/app/services/ai_service.py` *(created)* — Implemented strict free-only OpenRouter service:
  - `is_free_model_id()` allowing only `openrouter/free` or `:free` suffixes.
  - `is_zero_pricing()` verifying all numeric fields in OpenRouter `pricing` are `0`.
  - `_is_text_output_model()` filtering out non-text `$0` audio models (such as `google/lyria-3-pro-preview`).
  - `fetch_free_models()` querying and caching live `GET /api/v1/models` with ranked preference ordering (`nvidia/nemotron-3-ultra-550b-a55b:free`, `google/gemma-4-31b-it:free`, `nvidia/nemotron-3.5-super-vl:free`, `google/gemma-4-26b-a4b-it:free`, `nvidia/nemotron-3.5-lightning:free`, etc., plus `openrouter/free` fallback).
  - `build_free_candidate_chain()` raising `PaidModelBlockedError` on any non-free or unverified model ID.
  - `stream_free_completion()` streaming OpenRouter tokens with automatic pre-token free-only fallback on upstream `429`/API errors.
- `backend/app/prompts/base.py` *(created)* — `build_base_system_prompt()` using centralized `APP_NAME`.
- `backend/app/routers/models.py` *(created)* — `GET /api/models` (authenticated) and `GET /api/models/status`.
- `backend/app/routers/chat.py` *(created)* — `GET /api/sessions/{session_id}/messages` (owner-scoped) and `POST /api/chat/stream` (auto-creating a `BrainstormSession` on first prompt or appending to an owned session, streaming `meta`/`token`/`done`/`error` SSE events, and persisting both user and assistant messages to SQLite).
- `backend/app/main.py` *(modified)* — Mounted `models_router` and `chat_router`.
- `backend/tests/test_ai_service.py`, `test_models_api.py`, `test_chat.py` *(created)* — Added 28 backend tests covering paid-model rejection, non-zero pricing rejection, non-text audio filtering, `429` free fallback, SSE persistence, missing-API-key `503`, and cross-user `404` isolation.

#### 2. Frontend Streaming Chat UI & Live Models (`frontend/`)
- `frontend/src/types/index.ts` *(modified)* — Added `FreeModelInfo`, `ModelsListResponse`, `OpenRouterStatusResponse`, `SessionMessagesResponse`, `ChatStreamMeta`, `ChatStreamDone`.
- `frontend/src/lib/constants.ts` *(modified)* — Synced `CURATED_FREE_MODELS` fallback list with live verified `:free` model IDs (`nvidia/nemotron-3-ultra-550b-a55b:free`, `google/gemma-4-31b-it:free`, etc.).
- `frontend/src/lib/api.ts` *(modified)* — Added `getModels()`, `getOpenRouterStatus()`, `getSessionMessages()`, pure `parseSseChunkBuffer()`, and `streamChatMessage()` (`fetch` + `ReadableStream` SSE reader).
- `frontend/src/components/layout/ModelProvider.tsx` *(created)*, `frontend/src/hooks/useModels.ts` *(created)*, `frontend/src/components/layout/ModelSelector.tsx` *(modified)*, `frontend/src/components/layout/DashboardShell.tsx` *(modified)* — Shared live free-model context synced with the header `ModelSelector`.
- `frontend/src/hooks/useChat.ts` *(created)* — Session history loader, optimistic user/assistant streaming updates, abort/stop handling, and new-session URL transition callback.
- `frontend/src/components/chat/StreamingIndicator.tsx`, `MessageBubble.tsx`, `ChatInput.tsx`, `ChatArea.tsx`, `ChatWorkspace.tsx` *(created)* — Dark-aesthetic streaming chat UI with starter prompts, inline bold/code formatting, Enter/Shift+Enter keyboard shortcuts, and stop streaming control.
- `frontend/src/app/(dashboard)/chat/page.tsx` & `chat/[sessionId]/page.tsx` *(modified)* — Connected `/chat` and `/chat/[sessionId]` to `ChatWorkspace` with route-keyed state (`key={sessionId ?? "new"}`).
- `frontend/src/components/settings/OpenRouterModelsCard.tsx` *(created)* & `settings/page.tsx` *(modified)* — Replaced static model list with live verified free-pool status card and refresh control.
- `frontend/src/lib/__tests__/chat.test.ts` *(created)* — Added 4 tests verifying free-only constants, partial SSE chunk buffering, `ReadableStream` event handling, and `event: error` propagation.

### Technical Decisions & Issues Resolved
1. **Live OpenRouter Catalog Verification:** Queried `https://openrouter.ai/api/v1/models` (474 total models, 13 `$0/$0`) and discovered `deepseek/deepseek-r1:free` and `meta-llama/llama-4-maverick:free` were not active, while `google/lyria-3-*-preview` were `$0` audio models rather than text LLMs. Updated the ranked catalog and added `_is_text_output_model()` alongside `is_free_model_id()` + `is_zero_pricing()`.
2. **Route-Keyed `ChatWorkspace` Hydration:** Keyed `<ChatWorkspace key={sessionId ?? "new"} />` at page boundaries so `useChat` initializes cleanly without synchronous `setState` inside `useEffect`.
3. **Pre-Stream Guardrails:** Paid models (`400`) and missing OpenRouter keys (`503`) fail before creating any `BrainstormSession` row or opening an SSE stream.

### Verification Evidence (Executed After Final Edit)
- **Backend Lint (`ruff check .`):** `All checks passed!` (exit code `0`)
- **Backend Migrations (`alembic check`):** `No new upgrade operations detected.`
- **Backend Gravitas Runner (`verify.py --lang python --cmd ".venv/Scripts/python.exe -m pytest -v"`):**
  - `53 passed, 2 warnings in 7.42s` (28 new Phase 4 tests + 25 prior tests)
  - `VERDICT: PASS`
- **Frontend TypeScript (`npm.cmd run typecheck`):** Passed (exit code `0`)
- **Frontend ESLint (`npm.cmd run lint`):** Passed (exit code `0`)
- **Frontend Gravitas Runner (`verify.py --lang typescript --cmd "npm.cmd test"`):**
  - `3 passed (3)` files, `12 passed (12)` tests (`api.test.ts` + `auth.test.ts` + `chat.test.ts`)
  - `VERDICT: PASS`
- **Frontend Production Build (`npm.cmd run build`):** Compiled in `2.5s`, TypeScript in `4.9s`, generated 8/8 pages cleanly.
- **Live OpenRouter End-to-End Smoke Test (Uvicorn `:3001` + Next.js `:3000`):**
  - `GET /api/models/status` → `200` (`configured: true`, `reachable: true`, `free_only_enforced: true`, `free_model_count: 11`)
  - `GET /api/models` → `200` (`12` options including `auto`, `free_only_enforced: true`)
  - `POST /api/chat/stream` with `model: "openai/gpt-4o"` → `400` (`Blocked non-free model 'openai/gpt-4o'...`)
  - `POST /api/chat/stream` with `model: "auto"` → `200` (`48` SSE events, streamed and persisted via `nvidia/nemotron-3-ultra-550b-a55b:free`, `GET /api/sessions/{id}/messages` returned `2` persisted messages), followed by cleanup of the temporary smoke-test rows (`4` rows deleted).


---

## Phase 5 — Sessions CRUD (2026-11-30)

### Summary
Implemented full brainstorming session lifecycle management across FastAPI and Next.js: owner-isolated session CRUD (`GET/POST /api/sessions`, `GET/PATCH/DELETE /api/sessions/{session_id}`) with message/idea aggregate counts, status filtering, search, paid-model blocking, shared ownership helper refactor, and live sidebar management (`SessionProvider`, `useSession`, `SessionList`, `SessionItem`) supporting creation, switching, inline renaming, archiving/unarchiving, search, and confirmed deletion.

### Gravitas Policy Record
```json
{
  "planning": "compact",
  "context_depth": "dependency",
  "verification_depth": "impact",
  "delegation": "none",
  "reason_codes": ["multiple-files", "crud-endpoints", "shared-helper"]
}
```

### Files Created & Modified

#### 1. Backend Sessions API (`backend/`)
- `backend/app/schemas/session.py` *(created)* & `backend/app/schemas/__init__.py` *(modified)* — Added `SessionCreate`, `SessionUpdate`, `SessionPublic` (with `message_count` and `idea_count`), and `SessionListResponse` with title whitespace normalization.
- `backend/app/services/session_service.py` *(created)* — Extracted shared `get_owned_session()`, plus `validate_session_model_choice()` (enforcing `"auto"`, `:free`, or `openrouter/free`), batched `_get_session_counts()`, `serialize_session()`, `list_user_sessions()`, `create_user_session()`, `update_user_session()`, and `delete_user_session()`.
- `backend/app/routers/sessions.py` *(created)* — Exposed `GET /api/sessions` (with `status` and `q` query filters), `POST /api/sessions`, `GET /api/sessions/{session_id}`, `PATCH /api/sessions/{session_id}`, and `DELETE /api/sessions/{session_id}`.
- `backend/app/routers/chat.py` *(modified)* — Removed duplicate `_get_owned_session` and reused `get_owned_session` from `app.services.session_service`.
- `backend/app/main.py` *(modified)* — Mounted `sessions_router`.
- `backend/tests/test_sessions.py` *(created)* — Added 4 test suites covering `401` auth enforcement, create/list/count/rename/archive/search/cascade-delete lifecycle, paid-model & blank-title rejection, missing-template `404`, and cross-user `404` owner isolation.

#### 2. Frontend Session Management & Sidebar (`frontend/`)
- `frontend/src/types/index.ts` *(modified)* — Added `message_count`, `idea_count`, `SessionListResponse`, `SessionCreatePayload`, and `SessionUpdatePayload`.
- `frontend/src/lib/api.ts` *(modified)* — Added `listSessions()`, `createSession()`, `getSession()`, `updateSession()`, and `deleteSession()`.
- `frontend/src/components/sidebar/SessionProvider.tsx` *(created)* & `frontend/src/hooks/useSession.ts` *(created)* — React context and `useSession()` hook managing live sessions, filters (`active`/`archived`), search query, and CRUD mutations.
- `frontend/src/components/sidebar/SessionItem.tsx` *(created)* — Sidebar session item with active highlight, message count badge, inline rename (`Enter`/`Escape`), archive/unarchive menu item, and delete confirmation `Dialog`.
- `frontend/src/components/sidebar/SessionList.tsx` *(created)* — Searchable, filterable (`Active`/`Archived`) session list with loading and empty states.
- `frontend/src/components/sidebar/Sidebar.tsx` *(modified)* — Replaced the Phase 5 placeholder with `<SessionList />`, wired `+ New Session` creation button, and linked `Idea Board` / `Mind Map` dynamically to the active or latest session.
- `frontend/src/components/layout/DashboardShell.tsx` *(modified)* — Wrapped authenticated shell in `<SessionProvider>`.
- `frontend/src/components/layout/SessionWorkspaceBar.tsx` *(modified)* — Synced live session title from `SessionProvider` and added inline title renaming.
- `frontend/src/components/chat/ChatWorkspace.tsx` *(modified)* — Triggered `refreshSessions()` on session creation and completed turns so sidebar ordering and message counts stay current.
- `frontend/src/lib/__tests__/sessions.test.ts` *(created)* — Added unit tests for `listSessions` query building and create/get/update/delete API helpers.

### Technical Decisions & Issues Resolved
1. **Shared Ownership Helper (`get_owned_session`):** Eliminated duplicate ownership check logic between `routers/chat.py` and `routers/sessions.py` by consolidating into `app/services/session_service.py`.
2. **Batched Aggregate Counts:** Computed `message_count` and `idea_count` in two grouped SQL `COUNT` queries inside `_get_session_counts()` instead of per-session N+1 queries.
3. **Free-Only Model Check in Session CRUD:** Validated `model` fields on both `POST /api/sessions` and `PATCH /api/sessions/{id}` via `validate_session_model_choice()` so paid models cannot be saved even outside `/api/chat/stream`.

### Verification Evidence (Executed After Final Code Edit)
- **Backend Lint (`ruff check .`):** `All checks passed!` (exit code `0`)
- **Backend Migrations (`alembic check`):** `No new upgrade operations detected.`
- **Backend Gravitas Runner (`verify.py --lang python --cmd ".venv/Scripts/python.exe -m pytest -v"`):**
  - `57 passed, 2 warnings in 7.82s` (4 new session tests + 53 prior tests)
  - `VERDICT: PASS`
- **Frontend TypeScript (`npm.cmd run typecheck`):** Passed (exit code `0`)
- **Frontend ESLint (`npm.cmd run lint`):** Passed (exit code `0`)
- **Frontend Gravitas Runner (`verify.py --lang typescript --cmd "npm.cmd test"`):**
  - `4 passed (4)` files, `14 passed (14)` tests
  - `VERDICT: PASS`
- **Frontend Production Build (`npm.cmd run build`):** Compiled in `1.4s`, TypeScript in `3.0s`, generated 8/8 pages cleanly.
- **Live Full-Stack Session CRUD Smoke Test (Uvicorn `:3001` + Next.js `:3000`):**
  - `POST /api/sessions` (`201`) → `GET /api/sessions` (`200`, `total: 1`) → `PATCH /api/sessions/{id}` (`200`, renamed & archived) → `GET /chat/{id}` (`200`) → `DELETE /api/sessions/{id}` (`200` + `404` verify), followed by cleanup of the smoke-test user row.


---

## Phase 6 — Templates (2026-11-30)

### Summary
Implemented end-to-end brainstorming templates across FastAPI and Next.js: built-in & custom template API (`GET/POST /api/templates`, `DELETE /api/templates/{id}` with built-in protection), template prompt-layer + guided step injection into `POST /api/chat/stream`, automatic promotion of template-backed sessions, and the interactive `TemplatePicker` modal, `TemplateCard`, `TemplateStepsGuide` bar, and live clickable templates in `Sidebar` and `ChatArea`.

### Gravitas Policy Record
```json
{
  "planning": "compact",
  "context_depth": "dependency",
  "verification_depth": "impact",
  "delegation": "none",
  "reason_codes": ["multiple-files", "template-system", "prompt-layer"]
}
```

### Files Created & Modified

#### 1. Backend Templates API & Prompt Injection (`backend/`)
- `backend/app/schemas/template.py` *(created)* & `backend/app/schemas/__init__.py` *(modified)* — Added `TemplateStepSchema`, `TemplateCreate`, `TemplatePublic`, and `TemplateListResponse`.
- `backend/app/prompts/templates.py` *(created)* — Added `build_template_prompt_layer()` injecting template guidance, category, step list, and `[CURRENT STEP]` focus into the system prompt.
- `backend/app/routers/templates.py` *(created)* & `backend/app/main.py` *(modified)* — Implemented and mounted `GET /api/templates` (with optional `category` filter), `POST /api/templates` (case-insensitive duplicate `409` check), and `DELETE /api/templates/{id}` (`403` protection for built-in templates).
- `backend/app/schemas/chat.py` *(modified)* — Added `template_id` and `template_step` to `ChatStreamRequest`, plus `template_id`, `template_name`, `template_steps`, and `settings` to `SessionMessagesResponse`.
- `backend/app/routers/chat.py` *(modified)* — Injected `build_template_prompt_layer()` when a session has an attached template, tracked `template_step` in `session.settings`, and returned template metadata/steps in `get_session_messages()`.
- `backend/app/services/session_service.py` *(modified)* — Automatically promotes `framework` to `FrameworkType.TEMPLATE` and initializes `template_step` when `create_user_session()` receives a `template_id`.
- `backend/tests/test_templates.py` *(created)* — Added 5 test suites covering auth gating, seeded listing & category filter, custom creation/duplicate `409`/built-in `403` delete guard, template prompt + step injection, and direct `template_id` streaming.

#### 2. Frontend Template Picker & Guided Steps UI (`frontend/`)
- `frontend/src/types/index.ts` *(modified)* & `frontend/src/lib/api.ts` *(modified)* — Added `TemplateListResponse`, `TemplateCreatePayload`, extended `SessionMessagesResponse` & `StreamChatOptions`, and added `listTemplates()`, `createTemplate()`, `deleteTemplate()`.
- `frontend/src/components/templates/TemplateProvider.tsx` *(created)* & `frontend/src/hooks/useTemplates.ts` *(created)* — React context and `useTemplates()` hook loading templates, managing modal open state, creating/deleting custom templates, and launching template sessions via `startFromTemplate()`.
- `frontend/src/components/templates/TemplateCard.tsx` *(created)* — Template preview card with category badge, built-in/custom badge, step count, launch button, and delete action on custom templates.
- `frontend/src/components/templates/TemplatePicker.tsx` *(created)* — Modal `Dialog` with category filters, optional session topic input, template grid, and inline `Create Custom` template builder form.
- `frontend/src/components/templates/TemplateStepsGuide.tsx` *(created)* — Interactive step bar displayed in template-backed sessions allowing users to switch steps or run a step prompt directly.
- `frontend/src/hooks/useChat.ts` *(modified)*, `frontend/src/components/chat/ChatArea.tsx` *(modified)*, `frontend/src/components/chat/ChatWorkspace.tsx` *(modified)* — Wired `templateName`, `templateSteps`, `activeTemplateStep`, `"Browse Templates"` card, and `TemplateStepsGuide` step execution.
- `frontend/src/components/sidebar/Sidebar.tsx` *(modified)* & `frontend/src/components/layout/DashboardShell.tsx` *(modified)* — Mounted `<TemplateProvider>` and `<TemplatePicker />` in `DashboardShell`, and replaced static sidebar templates with live clickable templates + `Browse` modal trigger.
- `frontend/src/lib/__tests__/templates.test.ts` *(created)* — Added unit tests for `listTemplates()`, `createTemplate()`, `deleteTemplate()`, and `streamChatMessage()` template parameters.

### Technical Decisions & Issues Resolved
1. **Automatic Template Session Promotion:** Updated both `session_service.create_user_session()` and `routers/chat.py` to promote `framework` to `"template"` and default `settings.template_step` to step 1 whenever `template_id` is supplied.
2. **Built-In Template Protection:** Enforced `403 Forbidden` on `DELETE /api/templates/{id}` when `is_built_in` is true, while allowing users to create and delete custom templates safely.
3. **Test Isolation Preserved:** Kept `seed_templates()` explicit in `seed.py` and test fixtures rather than hitting `SessionLocal()` inside FastAPI `lifespan`, ensuring `TestClient` tests stay isolated from disk `app.db`.

### Verification Evidence (Executed After Final Code Edit)
- **Backend Lint (`ruff check .`):** `All checks passed!` (exit code `0`)
- **Backend Migrations (`alembic check`):** `No new upgrade operations detected.`
- **Backend Gravitas Runner (`verify.py --lang python --cmd ".venv/Scripts/python.exe -m pytest -v"`):**
  - `62 passed, 2 warnings in 5.97s` (5 new template tests + 57 prior tests)
  - `VERDICT: PASS`
- **Frontend TypeScript (`npm.cmd run typecheck`):** Passed (exit code `0`)
- **Frontend ESLint (`npm.cmd run lint`):** Passed (exit code `0`)
- **Frontend Gravitas Runner (`verify.py --lang typescript --cmd "npm.cmd test"`):**
  - `5 passed (5)` files, `17 passed (17)` tests
  - `VERDICT: PASS`
- **Frontend Production Build (`npm.cmd run build`):** Compiled in `1.4s`, TypeScript in `2.4s`, generated 8/8 pages cleanly.
- **Live Full-Stack Templates Smoke Test (Uvicorn `:3001` + Next.js `:3000`):**
  - `GET /api/templates` (`200`, `7` built-in templates) → `POST /api/sessions` with `template_id` (`201`, `framework: "template"`) → `GET /api/sessions/{id}/messages` (`200`, template name & `3` steps) → `POST /api/templates` custom (`201`) → `DELETE` built-in (`403`) → `DELETE` custom (`200`) → `GET /chat/{id}` (`200`), followed by smoke-user cleanup.



---

## Phase 7 — Frameworks (SCAMPER + Six Thinking Hats + Idea Shower) (2026-11-30)

### Summary
Implemented structured ideation frameworks across FastAPI and Next.js: SCAMPER (7-step lens `S`–`R`), Edward de Bono's Six Thinking Hats (`white`, `red`, `black`, `yellow`, `green`, `blue` with per-hat temperature and free-model task routing), and high-temperature Idea Shower mode (`temperature=1.0`, `mode="shower"`), along with mid-conversation framework switching (`PATCH /api/sessions/{session_id}` and inline `POST /api/chat/stream` overrides) and interactive frontend controls (`FrameworkSelector`, `ScamperGuide`, `SixHatsGuide`, interactive Thinking Mode starter buttons, and sidebar framework launchers).

### Gravitas Policy Record
```json
{
  "planning": "compact",
  "context_depth": "dependency",
  "verification_depth": "impact",
  "delegation": "none",
  "reason_codes": ["multiple-files", "framework-engines", "prompt-layer"]
}
```

### Files Created & Modified

#### 1. Backend Framework Prompt Engine & Orchestration (`backend/`)
- `backend/app/prompts/scamper.py` *(created)* — Defined 7 immutable `SCAMPER_STEPS` (`S: Substitute`, `C: Combine`, `A: Adapt`, `M: Modify`, `P: Put to Other Use`, `E: Eliminate`, `R: Reverse`), `get_scamper_step()` (resolving by key, title, or 1-based index), and `build_scamper_prompt_layer()`.
- `backend/app/prompts/sixhats.py` *(created)* — Defined `SIX_HATS` with calibrated per-hat temperatures and `task_type` routing (`black` at `0.5` → `"challenge"`, `white` at `0.55` & `blue` at `0.6` → `"general"`, `yellow` at `0.75` / `red` at `0.85` / `green` at `0.95` → `"brainstorm"`), `get_thinking_hat()`, and `build_sixhats_prompt_layer()`.
- `backend/app/services/brainstorm_service.py` *(created)* — Implemented `BrainstormExecutionPlan`, `build_idea_shower_prompt_layer()`, and `build_brainstorm_plan()` to assemble layered system prompts, resolved temperature (including optional overrides), `task_type`, and message metadata across `freeform`, `scamper`, `sixhats`, `template`, and `shower` mode.
- `backend/app/schemas/session.py` *(modified)* & `backend/app/schemas/chat.py` *(modified)* — Added `framework` to `SessionUpdate`, and added `framework`, `framework_step`, `mode`, plus optional `temperature` (`0.0–1.5`) to `ChatStreamRequest`.
- `backend/app/services/session_service.py` *(modified)* & `backend/app/routers/sessions.py` *(modified)* — Supported framework switching in `PATCH /api/sessions/{session_id}`, auto-initialized `scamper_step="S"` / `hat="white"`, and cleared `mode="shower"` when switching away from `freeform`.
- `backend/app/routers/chat.py` *(modified)* — Wired `build_brainstorm_plan()` into `POST /api/chat/stream`, persisted `framework`, `mode="shower"`, `scamper_step`, and `hat` updates on sessions, forwarded `plan.temperature` and `plan.task_type` to `stream_free_completion()`, and stored `plan.metadata` on assistant messages.
- `backend/tests/test_frameworks.py` *(created)* — Added 5 unit & integration tests covering SCAMPER resolution/prompts, Six Hats definitions/routing, `build_brainstorm_plan()` overrides, session framework switching, and SSE prompt/routing/metadata persistence.

#### 2. Frontend Framework Switcher & Guided Mode Bars (`frontend/`)
- `frontend/src/types/index.ts` *(modified)* — Extended `SessionUpdatePayload` with `framework?: FrameworkType` and exported `BrainstormMode = FrameworkType | "shower"`.
- `frontend/src/lib/constants.ts` *(modified)* & `frontend/src/lib/api.ts` *(modified)* — Added `SCAMPER_STEPS` and `SIX_HATS` constants matching backend definitions, and forwarded `framework`, `framework_step`, `mode`, and `temperature` in `StreamChatOptions` / `streamChatMessage()`.
- `frontend/src/components/sidebar/SessionProvider.tsx` *(modified)* & `frontend/src/hooks/useChat.ts` *(modified)* — Added `updateSessionFramework()` context action, hydrated `framework`, `activeMode`, `scamperStep`, and `thinkingHat` from `session.settings`, and added `applyLocalMode()` for pre-session configuration.
- `frontend/src/components/frameworks/FrameworkSelector.tsx` *(created)* — Added `Select` mode switcher supporting `Freeform`, `SCAMPER`, `Six Thinking Hats`, `Idea Shower`, and `template`.
- `frontend/src/components/frameworks/ScamperGuide.tsx` *(created)* — Built 7-step interactive SCAMPER bar (`S`–`R`) with `Step X/7` indicator, guiding question preview, and `Apply <Title>` prompt launcher.
- `frontend/src/components/frameworks/SixHatsGuide.tsx` *(created)* — Built 6-hat interactive perspective bar (`White`–`Blue`) showing color dot, perspective focus, calibrated temperature badge, and `Think (<Hat>)` trigger.
- `frontend/src/components/layout/SessionWorkspaceBar.tsx`, `frontend/src/components/chat/ChatArea.tsx`, `frontend/src/components/chat/ChatWorkspace.tsx`, `frontend/src/components/sidebar/Sidebar.tsx` *(modified)* — Mounted `FrameworkSelector` in `SessionWorkspaceBar`, rendered `ScamperGuide` / `SixHatsGuide` / Idea Shower banner alongside `TemplateStepsGuide`, and turned Thinking Mode badges and Sidebar Frameworks into interactive launchers.
- `frontend/src/lib/__tests__/frameworks.test.ts` *(created)* — Added 5 tests covering `SCAMPER_STEPS`, `SIX_HATS`, `FRAMEWORK_ITEMS`, `updateSession()`, and `streamChatMessage()` framework serialization.

### Technical Decisions & Issues Resolved
1. **Idea Shower Persistence Without Schema Migration:** Stored Idea Shower on `BrainstormSession` as `framework="freeform"` with `settings={"mode": "shower", "temperature": 1.0}` instead of altering the SQLite `FrameworkType` column enum, keeping DB compatibility while delivering distinct rapid-ideation prompting and `temperature=1.0`.
2. **Conflict-Free Edit Cleanup in `Sidebar.tsx`:** Removed an accidental duplicate `handleStartFramework` helper surfaced by TypeScript/ESLint unused-var checking, restoring clean `tsc` and zero-warning `eslint` passes.

### Verification Evidence (Executed After Final Code Edit)
- **Backend Lint (`ruff check .`):** `All checks passed!` (exit code `0`)
- **Backend Migrations (`alembic check`):** `No new upgrade operations detected.`
- **Backend Gravitas Runner (`verify.py --lang python --cmd ".venv/Scripts/python.exe -m pytest -v"`):**
  - `67 passed, 2 warnings in 6.51s` (5 new framework tests + 62 prior tests)
  - `VERDICT: PASS`
- **Frontend TypeScript (`npm.cmd run typecheck`):** Passed (exit code `0`)
- **Frontend ESLint (`npm.cmd run lint`):** Passed (exit code `0`, 0 warnings)
- **Frontend Gravitas Runner (`verify.py --lang typescript --cmd "npm.cmd test"`):**
  - `6 passed (6)` files, `22 passed (22)` tests
  - `VERDICT: PASS`
- **Frontend Production Build (`npm.cmd run build`):** Compiled in `1507ms`, TypeScript in `2.5s`, generated 8/8 pages cleanly.
- **Live Full-Stack Framework Smoke Test (Uvicorn `:3001` + Next.js `:3000`):**
  - Registered `smoke_phase7@example.com` (`201`) → `POST /api/sessions` (`201`, `framework: "scamper"`, `settings.scamper_step: "S"`) → `PATCH /api/sessions/{id}` (`200`, `framework: "sixhats"`, `settings.hat: "black"`) → `GET /api/sessions/{id}/messages` (`200`) → `GET /chat/{id}` (`200`), followed by smoke-user cleanup (`deleted_users=1`).



---

## Phase 8 — Idea Extraction & Cards (2026-11-30)

### Summary
Implemented end-to-end idea extraction and structured Idea Board / Card management across FastAPI and Next.js: a strict free-only non-streaming OpenRouter completion helper (`complete_free_prompt()`), hybrid AI + deterministic markdown/JSON idea extraction with case-insensitive deduplication (`POST /api/sessions/{session_id}/ideas/extract`), owner-scoped Idea CRUD + status/priority/tag updates (`GET/POST /api/sessions/{session_id}/ideas`, `PATCH/DELETE /api/ideas/{idea_id}`), interactive Kanban/Grid Idea Board (`IdeaBoard`, `IdeaCard`, `CreateIdeaDialog`, `useIdeas`) at `/ideas/[sessionId]`, and in-chat auto-extract toggle + per-message `"Extract Ideas"` triggers (`ChatWorkspace`, `ChatArea`, `MessageBubble`, `SessionWorkspaceBar`).

### Gravitas Policy Record
```json
{
  "planning": "compact",
  "context_depth": "dependency",
  "verification_depth": "impact",
  "delegation": "none",
  "reason_codes": ["multiple-files", "ai-extraction", "crud-endpoints", "idea-board-ui"]
}
```

### Files Created & Modified

#### 1. Backend Idea Extraction Engine & CRUD API (`backend/`)
- `backend/app/schemas/idea.py` *(created)* & `backend/app/schemas/__init__.py` *(modified)* — Added `IdeaCreate`, `IdeaUpdate`, `IdeaExtractRequest`, `IdeaPublic`, `IdeaListResponse`, and `IdeaExtractResponse`, including tag normalization (`_clean_tags`) and `priority` validation (`1–5`).
- `backend/app/prompts/extraction.py` *(created)* — Added `build_idea_extraction_messages()` instructing OpenRouter free models to emit strict JSON `{ "ideas": [...] }` records.
- `backend/app/services/ai_service.py` *(modified)* — Extracted shared `_openrouter_headers()` and added `complete_free_prompt()` enforcing `is_free_model_id()` and `build_free_candidate_chain()` with free-only fallback across verified `$0/$0` models.
- `backend/app/services/idea_service.py` *(created)* — Implemented `get_owned_idea()`, `list_session_ideas()` (status/category/search filters + priority ordering), `create_session_idea()`, `update_user_idea()` (explicit `model_fields_set` handling allowing priority clearing), `delete_user_idea()`, `parse_ideas_from_raw_output()`, `parse_ideas_heuristic()`, and `extract_ideas_for_session()` with session-level duplicate title filtering.
- `backend/app/routers/ideas.py` *(created)* & `backend/app/main.py` *(modified)* — Implemented and mounted `GET /api/sessions/{session_id}/ideas`, `POST /api/sessions/{session_id}/ideas`, `POST /api/sessions/{session_id}/ideas/extract`, `PATCH /api/ideas/{idea_id}`, and `DELETE /api/ideas/{idea_id}` with `PaidModelBlockedError` → `400` enforcement.
- `backend/tests/test_ideas.py` *(created)* — Added 5 tests covering auth gating (`401`), CRUD/filtering/priority-clearing/`idea_count` sync, cross-user `404` owner isolation, deterministic markdown parsing, paid-model rejection (`400`), AI extraction + duplicate skipping, and heuristic fallback.

#### 2. Frontend Idea Board, Cards & In-Chat Extraction (`frontend/`)
- `frontend/src/types/index.ts` *(modified)* & `frontend/src/lib/api.ts` *(modified)* — Added `IdeaListResponse`, `IdeaCreatePayload`, `IdeaUpdatePayload`, `IdeaExtractPayload`, `IdeaExtractResponse`, and API helpers `listSessionIdeas()`, `createIdea()`, `extractSessionIdeas()`, `updateIdea()`, and `deleteIdea()`.
- `frontend/src/hooks/useIdeas.ts` *(created)* — Built session idea state loader, CRUD mutators, `runExtraction()`, extraction summary notices, and `refreshSessions()` sync for global idea counts.
- `frontend/src/components/ideas/IdeaCard.tsx` *(created)* — Built interactive Idea Card supporting priority star rating (`1–5` with toggle-off clear), status transitions (`raw`, `refined`, `actionable`, `archived`), copy-to-clipboard, inline edit `Dialog`, tags/category badges, and deletion.
- `frontend/src/components/ideas/CreateIdeaDialog.tsx` *(created)* & `frontend/src/components/ideas/IdeaBoard.tsx` *(created)* — Built manual idea creation modal and full Kanban Board / Grid switcher with search, category filter, archived column toggle, and `Extract from Chat` action.
- `frontend/src/app/(dashboard)/ideas/[sessionId]/page.tsx` *(modified)* — Replaced the Phase 2 static layout shell with the live `<IdeaBoard sessionId={sessionId} />`.
- `frontend/src/hooks/useChat.ts`, `frontend/src/components/chat/MessageBubble.tsx`, `frontend/src/components/chat/ChatArea.tsx`, `frontend/src/components/chat/ChatWorkspace.tsx`, `frontend/src/components/layout/SessionWorkspaceBar.tsx` *(modified)* — Added `onAssistantMessageComplete` callback, `"Auto-extract: On/Off"` toggle, per-message `"Extract Ideas"` + `"Open Board"` controls, and live `idea_count` badge on the `Ideas` workspace tab.
- `frontend/src/lib/__tests__/ideas.test.ts` *(created)* — Added 3 unit tests covering `listSessionIdeas()` query serialization, `createIdea()`/`updateIdea()`/`deleteIdea()`, and `extractSessionIdeas()`.

### Technical Decisions & Issues Resolved
1. **Non-Blocking Hybrid Extraction Pipeline:** Kept `POST /api/chat/stream` focused on responsive SSE token delivery while wiring automatic post-stream extraction (`Auto-extract: On`) plus manual per-message and board-level `Extract from Chat` actions backed by `complete_free_prompt()` and deterministic markdown/JSON fallback so rate-limit blips never break ideation.
2. **Duplicate Suppression & Explicit Nullability:** Deduplicated extracted titles case-insensitively per session and used `payload.model_fields_set` in `update_user_idea()` so users can both assign and clear 1–5 priority stars cleanly.

### Verification Evidence (Executed After Final Code Edit)
- **Backend Lint (`ruff check .`):** `All checks passed!` (exit code `0`)
- **Backend Migrations (`alembic check`):** `No new upgrade operations detected.`
- **Backend Gravitas Runner (`verify.py --lang python --cmd ".venv/Scripts/python.exe -m pytest -v"`):**
  - `72 passed, 2 warnings in 16.32s` (5 new idea tests + 67 prior tests)
  - `VERDICT: PASS`
- **Frontend TypeScript (`npm.cmd run typecheck`):** Passed (exit code `0`)
- **Frontend ESLint (`npm.cmd run lint`):** Passed (exit code `0`, 0 warnings)
- **Frontend Gravitas Runner (`verify.py --lang typescript --cmd "npm.cmd test"`):**
  - `7 passed (7)` files, `25 passed (25)` tests (`VERDICT: PASS`)
- **Frontend Production Build (`npm.cmd run build`):** Compiled in `3.5s`, TypeScript in `4.4s`, generated 8/8 pages cleanly.
- **Live Full-Stack Phase 8 Smoke Test (Uvicorn `:3001` + Next.js `:3000`):**
  - Registered `smoke_phase8@example.com` (`201`) → manual `POST /api/sessions/{id}/ideas` (`201`) → paid-model rejection on `extract` (`400`) → live OpenRouter free-model `POST /api/sessions/{id}/ideas/extract` (`200`, `method=ai`, `model=nvidia/nemotron-3-ultra-550b-a55b:free`, `created=2`) → `GET /api/sessions/{id}/ideas` (`list_total=3`) → `PATCH /api/ideas/{id}` (`200`, `status=actionable`, `priority=5`) → `DELETE /api/ideas/{id}` (`200`) → `GET /ideas/{id}` (`200`), followed by smoke-user cleanup (`deleted_users=1`).



---

## Phase 9 — Idea Refinement (2026-11-30)

### Summary
Implemented AI-assisted idea refinement actions (`Expand`, `Combine`, `Challenge`, and `Reframe`) across FastAPI and Next.js: structured refinement prompt builders (`backend/app/prompts/refinement.py`), `POST /api/chat/refine` persisting user/assistant turns and linked child `Idea` cards (`parent_idea_id`), fast structured model routing + `reasoning.effort` control in `complete_free_prompt()` avoiding empty thinking-token exhaustion, and interactive refinement controls (`IdeaActions`, `RefineIdeaDialog`, multi-select Combine bar, and parent/child lineage badges on `IdeaCard` and `IdeaBoard`).

### Gravitas Policy Record
```json
{
  "planning": "compact",
  "context_depth": "dependency",
  "verification_depth": "impact",
  "delegation": "none",
  "reason_codes": ["multiple-files", "refinement-engine", "lineage-parent-child", "idea-actions-ui"]
}
```

### Files Created & Modified

#### 1. Backend Refinement Engine & API (`backend/`)
- `backend/app/prompts/refinement.py` *(created)* — Defined `RefinementAction` (`expand`, `combine`, `challenge`, `reframe`), `REFINEMENT_SPECS` with calibrated temperatures & routing (`expand` `0.65`, `combine` `0.8`, `challenge` `0.45` → `"challenge"`, `reframe` `0.85`), and `build_refinement_messages()`.
- `backend/app/schemas/idea.py` *(modified)* & `backend/app/schemas/__init__.py` *(modified)* — Added `ChatRefineRequest` and `ChatRefineResponse`.
- `backend/app/services/ai_service.py` *(modified)* — Updated `TASK_MODEL_PREFERENCES["general"]` to prioritize fast verified `:free` models (`google/gemma-4-31b-it:free`, `google/gemma-4-26b-a4b-it:free`, `nvidia/nemotron-3.5-lightning:free`, `nvidia/nemotron-3.5-super-vl:free`) ahead of slower 550B fallback, passed `extra_body={"reasoning": {"effort": "low"|"none"}}` and a `<=25s` per-attempt timeout in `complete_free_prompt()` so reasoning models emit full structured text instead of timing out or returning empty content.
- `backend/app/services/idea_service.py` *(modified)* — Extended `_decode_json_candidates()` for single-object idea JSON dicts, added `strip_json_code_fences()`, and implemented `refine_ideas()` validating ownership, session uniformity, 2+ unique ideas for `combine`, paid-model blocking, message persistence, and linked child `Idea` card creation (`parent_idea_id`, `status=REFINED`).
- `backend/app/routers/chat.py` *(modified)* — Added `POST /api/chat/refine` mapping `PaidModelBlockedError` → `400`, `AIConfigurationError` → `503`, and `AIUpstreamError` → `502`.
- `backend/tests/test_refinement.py` *(created)* — Added 3 test suites verifying auth gating (`401`), validation guards (paid model `400`, `<2` ideas for `combine`, cross-session mix `400`, missing API key `503`, cross-user `404`), `expand` / `challenge` / `combine` / `reframe` child lineage, JSON stripping, fallback card generation, and chat history persistence.

#### 2. Frontend Refinement Actions & Lineage UI (`frontend/`)
- `frontend/src/types/index.ts` *(modified)* & `frontend/src/lib/api.ts` *(modified)* — Added `RefinementAction`, `ChatRefinePayload`, `ChatRefineResponse`, and `refineIdeas()`.
- `frontend/src/hooks/useIdeas.ts` *(modified)* — Added `isRefining` and `refineSelectedIdeas()` prepending newly created child cards and syncing `refreshSessions()`.
- `frontend/src/components/ideas/IdeaActions.tsx` *(created)* — Built `REFINEMENT_META` and `RefineIdeaDialog` supporting single-idea mode switching (`Expand`, `Challenge`, `Reframe`), multi-idea `Combine`, custom direction instructions, optional child-card toggle, analysis preview, and chat link.
- `frontend/src/components/ideas/IdeaCard.tsx` *(modified)* & `frontend/src/components/ideas/IdeaBoard.tsx` *(modified)* — Added Combine multi-select checkboxes, sticky Combine bar (`>=2` ideas), `Expand`/`Challenge`/`Reframe` card buttons, and `From: <Parent>` / `N branch(es)` lineage badges.
- `frontend/src/lib/__tests__/refinement.test.ts` *(created)* — Added 3 tests covering `refineIdeas()` payload serialization, `combine` multi-ID calls, and `ApiError` rejection handling.

### Technical Decisions & Issues Resolved
1. **Non-Streaming Free Reasoning-Token Timeout Fix:** Live smoke testing caught an HTTP `ReadTimeout` (`77.64s` on `nemotron-3-ultra-550b` + `len=0` empty content on default reasoning effort when models spent `max_tokens` inside internal reasoning). Adding `extra_body={"reasoning": {"effort": "none"|"low"}}` alongside fast-first `general` ordering in `complete_free_prompt()` cut live OpenRouter refinement latency to `9.56s–20.77s`.
2. **Non-Destructive Parent/Child Idea Lineage:** Persisted derived cards with `parent_idea_id`, `status="refined"`, and action tags while retaining original parent ideas intact and logging every refinement turn in session chat history.

### Verification Evidence (Executed After Final Edit)
- **Backend Lint & Migrations:** `ruff check .` (`All checks passed!`) and `alembic check` (`No new upgrade operations detected.`)
- **Backend Gravitas Runner (`verify.py --lang python --cmd ".venv/Scripts/python.exe -m pytest -v"`):**
  - `75 passed, 2 warnings in 8.67s` (3 new refinement tests + 72 prior tests)
  - `VERDICT: PASS`
- **Frontend TypeScript (`npm.cmd run typecheck`):** Passed (exit code `0`)
- **Frontend ESLint (`npm.cmd run lint`):** Passed (exit code `0`, 0 warnings)
- **Frontend Gravitas Runner (`verify.py --lang typescript --cmd "npm.cmd test"`):**
  - `8 passed (8)` files, `28 passed (28)` tests (`VERDICT: PASS`)
- **Frontend Production Build (`npm.cmd run build`):** Compiled in `2.4s`, TypeScript in `3.5s`, generated 8/8 pages cleanly.
- **Live Full-Stack Phase 9 Smoke Test (Uvicorn `:3001` + Next.js `:3000`):**
  - Registered `smoke_phase9@example.com` (`201`) → paid-model rejection (`400`) → live OpenRouter `expand` (`200` in `20.77s`, `nvidia/nemotron-3.5-lightning:free`, linked child `"Apartment Roof Smart Pre-Drain"`) → live OpenRouter `combine` (`200` in `9.56s`, `nvidia/nemotron-3.5-lightning:free`, hybrid `"Sponge-Irrigation Mesh"`) → `msgs=4`, `ideas=4`, `GET /ideas/{id}` (`200`), followed by smoke-user cleanup (`deleted_users=1`).



---

## Phase 10 — Mind Map Visualization (2026-11-30)

### Summary
Implemented interactive Mind Map visualization across FastAPI and Next.js: deterministic hierarchical graph assembly preserving Phase 9 parent-child refinement edges (`GET /api/sessions/{session_id}/mindmap`), free-only OpenRouter thematic clustering (`POST /api/sessions/{session_id}/mindmap/ai`), and an interactive dark-themed `@xyflow/react` v13 canvas (`MindMapView`, custom `TopicNode` / `BranchNode` / `IdeaNode`, client-side Tree vs Radial auto-layout engine, MiniMap, Controls, Fit View, archive toggle, and a live Node Details inspector supporting inline priority/status updates) at `/mindmap/[sessionId]`.

### Gravitas Policy Record
```json
{
  "planning": "compact",
  "context_depth": "dependency",
  "verification_depth": "impact",
  "delegation": "none",
  "reason_codes": ["multiple-files", "mindmap-graph", "react-flow-ui", "new-dependency"]
}
```

### Files Created & Modified

#### 1. Backend Mind Map Graph & AI Clustering (`backend/`)
- `backend/app/schemas/mindmap.py` *(created)* & `backend/app/schemas/__init__.py` *(modified)* — Defined `MindMapNodeData`, `MindMapNode`, `MindMapEdge`, `MindMapBranch`, `MindMapGenerateRequest`, and `MindMapResponse`.
- `backend/app/prompts/mindmap.py` *(created)* — Added `build_mindmap_clustering_messages()` prompting free models to emit strict `{ "topic": ..., "branches": [{"label": ..., "idea_ids": [...]}] }` JSON clusters.
- `backend/app/services/mindmap_service.py` *(created)* — Implemented `build_mindmap_from_ideas()` with collision-free subtree span spacing, recursive child-refinement tree placement (`parent_idea_id`), cycle protection, `get_session_mindmap()`, and `generate_ai_mindmap()` enforcing `validate_session_model_choice()` and persisting clustered branch labels onto owned `Idea.category` rows.
- `backend/app/routers/ideas.py` *(modified)* — Mounted `GET /api/sessions/{session_id}/mindmap` (with `include_archived` query support) and `POST /api/sessions/{session_id}/mindmap/ai` (mapping `PaidModelBlockedError` → `400`, `AIConfigurationError` → `503`, `AIUpstreamError` → `502`).
- `backend/tests/test_mindmap.py` *(created)* — Added 3 tests verifying auth (`401`) & owner isolation (`404`), empty-session topic node, parent-child horizontal depth placement & `idea-refinement` edge generation, `include_archived` toggling, paid-model blocking (`400`), and mocked AI branch clustering persistence.

#### 2. Frontend React Flow Canvas & Auto-Layout (`frontend/`)
- `frontend/package.json` & `frontend/package-lock.json` *(modified)* — Installed `@xyflow/react` `^13.0.3` (React 19 compatible, 0 vulnerabilities).
- `frontend/src/types/index.ts` *(modified)* & `frontend/src/lib/api.ts` *(modified)* — Added Mind Map graph TypeScript interfaces plus `getSessionMindMap()` and `clusterMindMapWithAi()`.
- `frontend/src/lib/mindmapLayout.ts` *(created)* — Implemented pure `buildFlowElements()` supporting both `"tree"` (server-computed horizontal subtree layout) and `"radial"` (weighted 360-degree polar orbit coordinates around the central topic).
- `frontend/src/components/mindmap/MindMapNodes.tsx` *(created)* & `frontend/src/components/mindmap/MindMapView.tsx` *(created)* — Built studio-dark custom React Flow nodes (`TopicNode`, `BranchNode`, color-coded `IdeaNode` by status with priority badge and child branch count), `<ReactFlow forceColorMode="dark">` with dotted `<Background>`, `<Controls>`, color-coded `<MiniMap>`, toolbar (`Tree`/`Radial`, `Fit View`, `Archived`, `Refresh`, `AI Organize`), and interactive right-hand Node Details drawer with live status & 1–5 priority editing.
- `frontend/src/app/(dashboard)/mindmap/[sessionId]/page.tsx` *(modified)* — Replaced the Phase 2 placeholder shell with `<MindMapView sessionId={sessionId} />`.
- `frontend/src/lib/__tests__/mindmap.test.ts` *(created)* — Added 2 tests verifying API calls (`getSessionMindMap`, `clusterMindMapWithAi`) and `"tree"` / `"radial"` layout geometry.

### Technical Decisions & Issues Resolved
1. **Verified `@xyflow/react` v13 API Compatibility:** Inspected `node_modules/@xyflow/react/dist/index.d.ts` before authoring components, catching the v13 `forceColorMode="dark"` prop naming and `NodeProps<MindMapFlowNode>` generic typing upfront so TypeScript compiled cleanly on the first run.
2. **Instant Client-Side Tree/Radial Switching:** Kept `layoutMode` decoupled from `useEffect` fetch dependencies via `layoutModeRef` so toggling between horizontal Tree and Radial layouts re-computes coordinates in-memory without redundant API calls.

### Verification Evidence (Executed After Final Edit)
- **Backend Lint & Migrations:** `ruff check .` (`All checks passed!`) and `alembic check` (`No new upgrade operations detected.`)
- **Backend Gravitas Runner (`verify.py --lang python --cmd ".venv/Scripts/python.exe -m pytest -v"`):**
  - `78 passed, 2 warnings in 10.02s` (3 new mindmap tests + 75 prior tests)
  - `VERDICT: PASS`
- **Frontend TypeScript (`npm.cmd run typecheck`):** Passed (exit code `0`)
- **Frontend ESLint (`npm.cmd run lint`):** Passed (exit code `0`, 0 warnings)
- **Frontend Gravitas Runner (`verify.py --lang typescript --cmd "npm.cmd test"`):**
  - `9 passed (9)` files, `30 passed (30)` tests (`VERDICT: PASS`)
- **Frontend Production Build (`npm.cmd run build`):** Compiled in `1761ms`, TypeScript in `3.5s`, generated 8/8 pages cleanly.
- **Live Full-Stack Phase 10 Smoke Test (Uvicorn `:3001` + Next.js `:3000`):**
  - Registered `smoke_phase10@example.com` (`201`) → `GET /api/sessions/{id}/mindmap` (`200`, `nodes=5`, `edges=4` with `idea-refinement` edge) → paid-model rejection (`400`) → live OpenRouter `POST /api/sessions/{id}/mindmap/ai` (`200` in `6.85s`, `method=ai`, `model=nvidia/nemotron-3.5-lightning:free`, `branches=2`) → `GET /mindmap/{id}` (`200`), followed by smoke-user cleanup (`deleted_users=1`).



---

## Phase 11 — Export (2026-11-30)

### Summary
Implemented full session export across FastAPI and Next.js supporting formatted Markdown (`.md`), structured JSON (`.json`), and clean vector PDF reports (`.pdf`): owner-scoped backend endpoints (`GET /api/export/{session_id}/markdown`, `/json`, `/pdf`) powered by `export_service.py` + `fpdf2==2.9.0` with Unicode-to-Latin-1 normalization, `Content-Disposition` filename exposure in CORS, and an interactive `ExportDialog` modal wired into the workspace `Export` button with format cards, transcript/archived toggles, live Markdown preview, clipboard copy, and authenticated Blob download.

### Gravitas Policy Record
```json
{
  "planning": "compact",
  "context_depth": "dependency",
  "verification_depth": "impact",
  "delegation": "none",
  "reason_codes": ["multiple-files", "export-service", "binary-pdf", "new-dependency"]
}
```

### Files Created & Modified

#### 1. Backend Export Service & Endpoints (`backend/`)
- `backend/pyproject.toml` *(modified)* — Added `"fpdf2>=2.8.0,<3.0.0"` dependency (`fpdf2==2.9.0`, `fonttools==4.69.1`, `pillow==13.0.0` installed into `.venv` via `uv`).
- `backend/app/services/export_service.py` *(created)* — Implemented `ExportBundle`, `load_export_bundle()`, `build_export_filename()`, `_pdf_safe_text()`, `render_markdown_export()`, `render_json_export()`, and `render_pdf_export()` (`_SessionReportPDF` using `fpdf2.FPDF`), including grouped status sections (`Actionable`, `Refined`, `Raw`, optional `Archived`), parent-child lineage (`Derived from`), tags/priority annotations, and optional chat transcript.
- `backend/app/routers/export.py` *(created)* & `backend/app/main.py` *(modified)* — Implemented and mounted `GET /api/export/{session_id}/markdown`, `/json`, and `/pdf` with `include_transcript` & `include_archived` query parameters, strict `get_owned_session()` authorization, and `expose_headers=["Content-Disposition"]` on `CORSMiddleware`.
- `backend/tests/test_export.py` *(created)* — Added tests covering auth (`401`) & owner isolation (`404`) across all three export formats, parent-child lineage & status grouping in Markdown, transcript/archive flags in JSON, Unicode/emoji punctuation resilience, and `%PDF-` binary output validation.

#### 2. Frontend Export Dialog & Download Client (`frontend/`)
- `frontend/src/lib/api.ts` *(modified)* — Added `ExportFormat`, `ExportOptions`, `buildExportUrl()`, `parseContentDispositionFilename()`, `fetchExportPreviewMarkdown()`, and `downloadSessionExport()` performing credentialed Blob downloads.
- `frontend/src/components/export/ExportDialog.tsx` *(created)* — Built interactive export modal with Markdown/PDF/JSON format cards, `includeTranscript` & `includeArchived` checkboxes, live Markdown preview pane (`ScrollArea`), `Copy Markdown` clipboard action, and format-aware download button.
- `frontend/src/components/layout/SessionWorkspaceBar.tsx` *(modified)* — Activated the previously disabled `Export` button for persisted UUID sessions and mounted `<ExportDialog />`.
- `frontend/src/lib/__tests__/export.test.ts` *(created)* — Added 3 tests verifying `buildExportUrl()`, `parseContentDispositionFilename()`, `fetchExportPreviewMarkdown()`, and `ApiError` propagation.

### Technical Decisions & Issues Resolved
1. **Server-Side Vector PDF Generation via `fpdf2`:** Implemented `GET /api/export/{id}/pdf` cleanly on the backend with pure-Python `fpdf2` + `_pdf_safe_text()` punctuation/Unicode normalization instead of relying solely on browser `html2pdf.js` / `html2canvas` (which frequently fails on Tailwind v4 `oklch()` styles), ensuring reliable downloads even for sessions containing emojis (`🚀`, `★`) and typographic dashes/arrows (`—`, `→`).
2. **CORS Attachment Filename Exposure:** Exposed `Content-Disposition` via `CORSMiddleware` so client-side authenticated Blob downloads preserve sanitized `ideaforge-<title>.<ext>` filenames across `:3000` → `:3001`.

### Verification Evidence (Executed After Final Edit)
- **Backend Lint (`ruff check .`):** `All checks passed!` (exit code `0`)
- **Backend Migrations (`alembic check`):** `No new upgrade operations detected.`
- **Backend Gravitas Runner (`verify.py --lang python --cmd ".venv/Scripts/python.exe -m pytest -v"`):**
  - `80 passed, 2 warnings in 10.46s` (2 new export tests + 78 prior tests)
  - `VERDICT: PASS`
- **Frontend TypeScript (`npm.cmd run typecheck`):** Passed (exit code `0`)
- **Frontend ESLint (`npm.cmd run lint`):** Passed (exit code `0`, 0 warnings)
- **Frontend Gravitas Runner (`verify.py --lang typescript --cmd "npm.cmd test"`):**
  - `10 passed (10)` files, `33 passed (33)` tests (`VERDICT: PASS`)
- **Frontend Production Build (`npm.cmd run build`):** Compiled in `1386ms`, TypeScript in `2.9s`, generated 8/8 pages cleanly.
- **Live Full-Stack Phase 11 Smoke Test (Uvicorn `:3001` + Next.js `:3000`):**
  - Registered `smoke_phase11@example.com` (`201`) → `GET /api/export/{id}/markdown` (`200`, `549B`) → `GET /api/export/{id}/json` (`200`, `ideas=2`) → `GET /api/export/{id}/pdf` (`200`, `1730B` `%PDF-` binary) → `GET /chat/{id}` (`200`), followed by smoke-user cleanup (`deleted_users=1`).



---

## Phase 12 — Polish & QA (2026-11-30)

### Summary
Completed final polish, keyboard-first ergonomics, error resilience, cross-cutting edge-case QA, and project documentation across all 12 phases: implemented the global `Ctrl+K` / `Cmd+K` **Quick Jump Command Palette** (`CommandPalette.tsx` + pure command builder `commands.ts`), dark-studio `not-found.tsx` and global/dashboard `error.tsx` recovery boundaries, session-error recovery link in `ChatWorkspace.tsx`, updated Settings copy + Keyboard Shortcuts reference, backend UUID validation & CORS header QA tests, comprehensive `README.md`, and full 12-phase live OpenRouter E2E QA verification.

### Gravitas Policy Record
```json
{
  "planning": "compact",
  "context_depth": "dependency",
  "verification_depth": "suite",
  "delegation": "none",
  "reason_codes": ["multiple-files", "command-palette", "error-boundaries", "qa-documentation"]
}
```

### Files Created & Modified

#### 1. Quick Jump Command Palette, Error Boundaries & Polish (`frontend/`)
- `frontend/src/lib/commands.ts` *(created)* & `frontend/src/components/layout/CommandPalette.tsx` *(created)* — Implemented `buildCommandItems()`, `filterCommandItems()`, and the keyboard-navigable (`ArrowUp`/`ArrowDown`/`Enter`/`Esc`) modal switching active sessions, workspace views (`Chat`, `Ideas`, `Mind Map`), framework starters (`Freeform`, `SCAMPER`, `Six Thinking Hats`, `Idea Shower`), Templates modal, and Settings.
- `frontend/src/components/layout/Header.tsx` *(modified)* & `frontend/src/components/layout/DashboardShell.tsx` *(modified)* — Wired the global `Ctrl+K` / `Cmd+K` shortcut listener and added the `Quick Jump Ctrl+K` trigger button to the sticky header.
- `frontend/src/app/not-found.tsx`, `frontend/src/app/error.tsx`, `frontend/src/app/(dashboard)/error.tsx` *(created)* — Added dark-themed 404 and client error recovery boundaries with retry & safe chat links.
- `frontend/src/app/(dashboard)/settings/page.tsx` *(modified)* & `frontend/src/components/chat/ChatWorkspace.tsx` *(modified)* — Updated backend connectivity description to reflect live `httpOnly` JWT sessions, added a **Keyboard Shortcuts** panel, and added a `New Chat` recovery action inside chat error alerts.
- `frontend/src/lib/__tests__/commands.test.ts` *(created)* — Added 3 tests verifying context-aware `Switch View` injection and case-insensitive command filtering.

#### 2. Edge-Case QA Tests & Documentation (`backend/` & root)
- `backend/tests/test_qa_edge_cases.py` *(created)* — Added QA integration tests confirming malformed UUIDs return HTTP `422` across session, message, idea, mindmap, and export routes, and verifying CORS exposes `Content-Disposition`.
- `README.md` *(created)* — Authored complete repository overview, strict free-only model policy, project tree, Windows/local setup guide, and verification commands.

### Verification Evidence (Final Post-Edit Full QA)
- **Backend Lint (`ruff check .`):** `All checks passed!` (exit code `0`)
- **Backend Migrations (`alembic check`):** `No new upgrade operations detected.`
- **Backend Gravitas Runner (`verify.py --lang python --cmd ".venv/Scripts/python.exe -m pytest -v"`):**
  - `82 passed, 2 warnings in 11.06s` (2 new QA tests + 80 prior tests)
  - `VERDICT: PASS`
- **Frontend TypeScript (`npm.cmd run typecheck`):** Passed (exit code `0`)
- **Frontend ESLint (`npm.cmd run lint`):** Passed (exit code `0`, 0 warnings)
- **Frontend Gravitas Runner (`verify.py --lang typescript --cmd "npm.cmd test"`):**
  - `11 passed (11)` files, `36 passed (36)` tests (`VERDICT: PASS`)
- **Frontend Production Build (`npm.cmd run build`):** Compiled in `1859ms`, TypeScript in `2.0s`, generated 8/8 routes cleanly.
- **Full 12-Phase Live E2E Smoke Suite (Uvicorn `:3001` + Next.js `:3000` + Live OpenRouter):**
  - Registered `qa_final@example.com` (`201`) → `free_only_enforced=True`, `templates>=7`, paid model rejected (`400`) → live SCAMPER SSE stream (`nvidia/nemotron-3-ultra-550b-a55b:free`) → extracted `2` ideas → `expand` refinement (`nvidia/nemotron-3.5-lightning:free`, linked `parent_idea_id`) → Mind Map graph (`5` nodes with `idea-refinement` edge) → exported `.md`, `.json`, and `.pdf` (`5222B`) → verified `7/7` Next.js routes returned `200` and unknown path returned `404`, followed by database cleanup (`deleted_users=1`).



---

## Post-Phase 12 UI Hotfix — Locked Viewport, Fixed Sidebar & Sticky Chat Composer (2026-11-30)

### Summary
Resolved viewport height overflow, sidebar/composer scroll detachment, and horizontal card/composer alignment issues reported after reviewing the live `/chat` view:
- Locked `DashboardShell` to `h-dvh overflow-hidden` with `min-h-0` inner flex constraints so the top `Header` and left `Sidebar` remain fixed inside the viewport and `Sidebar` scrolls strictly inside its internal `ScrollArea`.
- Refactored `ChatWorkspace` to a strict `h-full min-h-0 overflow-hidden` flex column keeping `SessionWorkspaceBar` + framework guides pinned at top, `ChatInput` permanently docked/sticky at bottom (`shrink-0`), and only `ChatArea` scrolling independently with `[scrollbar-gutter:stable]`.
- Standardized horizontal padding (`max-w-4xl px-4 sm:px-6`) across welcome view, streamed messages, and composer input, centered the empty welcome view cleanly inside remaining height, converted the 4 Thinking Mode chips into a balanced `2x2` grid with matched card heights, applied independent scroll containers to `IdeaBoard` and `MindMapView`, and styled subtle dark 6px scrollbars in `globals.css`.

### Files Modified
- `frontend/src/components/layout/DashboardShell.tsx`
- `frontend/src/components/sidebar/Sidebar.tsx`
- `frontend/src/components/chat/ChatWorkspace.tsx`
- `frontend/src/components/chat/ChatArea.tsx`
- `frontend/src/components/ideas/IdeaBoard.tsx`
- `frontend/src/components/mindmap/MindMapView.tsx`
- `frontend/src/app/globals.css`

### Verification Evidence (After Final Edit)
- **Frontend TypeScript (`npm.cmd run typecheck`):** Passed (exit code `0`)
- **Frontend ESLint (`npm.cmd run lint`):** Passed (exit code `0`, 0 warnings)
- **Frontend Gravitas Runner (`verify.py --lang typescript --cmd "npm.cmd test"`):** `11 passed (11)` files, `36 passed (36)` tests (`VERDICT: PASS`)
- **Frontend Production Build (`npm.cmd run build`):** Compiled in `838ms`, TypeScript in `1885ms`, generated 8/8 routes cleanly.
- **Note on Live Browser Inspection:** Attempted automated Chrome verification via the `browser` subagent, which could not connect because Chrome DevTools remote debugging was not active in the user's running browser session (`DevToolsActivePort` not found). All static typechecks, lint, unit tests, and production builds passed cleanly.

---

## Post-Phase 12 UI Redesign — Minimal & Futuristic Home Experience (2026-11-30)

### Summary
Redesigned the `/chat` home experience and overall workspace chrome to remove visual clutter and establish a clean, minimal, slightly futuristic obsidian studio look while retaining all 12 phases of functionality and the locked fixed-sidebar + sticky-composer layout:
- **Atmospheric Surfaces (`frontend/src/app/globals.css`):** Refined `.studio-header-wash` to a `#07070a` obsidian backdrop with subtle violet aura and added `.futuristic-grid` (radially masked 44px architectural grid) plus `.glass-composer` (translucent blurred dark surface with soft violet glow on `:focus-within`).
- **Streamlined Header & Model Pill (`Header.tsx`, `ModelSelector.tsx`):** Removed debug `[TEMP NAME]` and redundant `BackendStatusBadge` chrome from the top bar; upgraded branding with a subtle glowing violet prism icon and refined `ModelSelector` into a `rounded-full` glass pill with an inline emerald free-only indicator.
- **Calm Navigation Rail (`Sidebar.tsx`, `SessionItem.tsx`):** Consolidated the overcrowded 4-section sidebar (~22 stacked items) into a clean `252px` `#0a0a0e` rail featuring a pinned `New Brainstorm` CTA, a focused scrollable `SessionList` with hover-revealed row actions (`opacity-0 group-hover:opacity-100`), and a compact 2×2 bottom utility dock (`Templates`, `Ideas`, `Mind Map`, `Settings`).
- **Centered Futuristic Home Hero & Sticky Chat Composer (`ChatArea.tsx`, `ChatInput.tsx`, `ChatWorkspace.tsx`):** Replaced the 5-card welcome clutter + stranded bottom box on `/chat` with a vertically centered `.futuristic-grid` Hero (*"What will we spark today?"*), an integrated `.glass-composer` `ChatInput` (`variant="hero"`) housing inline mode pills (`Freeform`, `SCAMPER`, `Six Hats`, `Idea Shower`) + `Templates` button, and 3 single-line starter spark chips. Once a conversation begins (`messages.length > 0 || isLoadingHistory`), `ChatWorkspace` smoothly switches to the active `max-w-3xl` stream with `ChatInput` (`variant="docked"`) pinned in the sticky bottom bar.
- **Modernized Message Bubbles (`MessageBubble.tsx`):** Styled user prompts into compact right-aligned glass pills and assistant turns into airy obsidian cards with subtle violet identity and rounded-full `Extract Ideas` / `Open Board` actions.

### Files Modified
- `frontend/src/app/globals.css`
- `frontend/src/components/layout/Header.tsx`
- `frontend/src/components/layout/ModelSelector.tsx`
- `frontend/src/components/sidebar/Sidebar.tsx`
- `frontend/src/components/sidebar/SessionItem.tsx`
- `frontend/src/components/chat/ChatInput.tsx`
- `frontend/src/components/chat/MessageBubble.tsx`
- `frontend/src/components/chat/ChatArea.tsx`
- `frontend/src/components/chat/ChatWorkspace.tsx`

### Verification Evidence (After Final Edit)
- **Frontend TypeScript (`npm.cmd run typecheck`):** Passed (`tsc --noEmit`, exit code `0`)
- **Frontend ESLint (`npm.cmd run lint`):** Passed (`eslint`, exit code `0`, 0 errors, 0 warnings)
- **Frontend Gravitas Runner (`verify.py --lang typescript --cmd "npm.cmd test"`):** `11 passed (11)` files, `36 passed (36)` tests (`VERDICT: PASS`)
- **Frontend Production Build (`npm.cmd run build`):** Compiled in `2.5s`, TypeScript in `3.0s`, generated 8/8 routes cleanly (`exit code 0`).

---

## Post-Phase 12 UI Overhaul — Stitch "Calm Canvas" Dual Light/Dark Theme, Editorial Landing Page & Auth Redesign (2026-12-01)

### Summary
Implemented a full dual Light/Dark editorial design system inspired by the user's Stitch design specification across the landing page (`/`), authentication routes (`/login`, `/register`), and every workspace route (`/chat`, `/ideas`, `/mindmap`, `/settings`):
- **Dual Light & Dark Theme Engine (`ThemeProvider.tsx`, `ThemeToggle.tsx`, `globals.css`, `layout.tsx`):**
  - Added `Instrument_Serif` (regular + italic) alongside `Geist` and `Geist_Mono` fonts via `next/font/google` and corrected Tailwind v4 radius tokens (`--radius-sm` through `--radius-2xl`) for consistent rounded surfaces.
  - Defined semantic tokens in `globals.css` for **Warm Alabaster Paper Light** (`#f8f6f2` background, `#ffffff` elevated paper cards, `#171615` ink, `#b86843` terracotta editorial highlight) and **Calm Charcoal Obsidian Dark** (`#0c0c0b` background, `#141413` cards, `#f4f1ea` bone ivory ink, `#d98a63` copper editorial highlight).
  - Built SSR/hydration-safe `ThemeProvider` via `useSyncExternalStore` + pre-paint theme init script (`ideaforge_theme`) + `ThemeToggle` pill/icon switcher available on the Landing navbar, Auth top bar, Dashboard Header, and an interactive `AppearanceCard` in `/settings`.
- **Stitch-Matched Editorial Landing Page (`/`, `LandingPage.tsx`, `page.tsx`):**
  - Replaced the immediate `/chat` redirect on `/` with a responsive Calm Canvas landing page featuring sticky section navigation (`Philosophy`, `Frameworks`, `Deconstruction`, `Practitioners`), theme switcher, and auth CTAs (`Sign In`, `Open Canvas →` / `Open Studio` when signed in).
  - Implemented all 5 Stitch sections: centered mixed-serif Hero with interactive Raw Thoughts preview composer (`Mode` switcher + `Dissect Concept →` passing `?prompt=...&mode=...`), 3-stage *Anatomy of Clarity* progression (`Raw Spark` → `Deconstruction` → `Artifacts`), *Built Against Algorithmic Noise* pillars (`01`–`03`), *For Practitioners* role grid, and the bottom *"Begin with clean slate clarity."* quick email registration & sign-in launcher.
- **Editorial Register & Login Experience (`(auth)/layout.tsx`, `AuthCardForm.tsx`, `LoginForm.tsx`, `RegisterForm.tsx`):**
  - Added top navigation bar with Landing back-link + `ThemeToggle`, mixed-serif headlines, Sign In / Register switcher pill, and query-param handoff (`?email=`, `?prompt=`, `?mode=`) directly into `/chat` (`ChatWorkspaceFromQuery.tsx` + `useChat.ts`).
- **Workspace-Wide Light/Dark Adaptation:**
  - Removed hardcoded dark hex classes and neon violet fills across `DashboardShell`, `Header`, `ModelSelector`, `UserMenu`, `Sidebar`, `SessionList`, `SessionItem`, `SessionWorkspaceBar`, `CommandPalette`, `ChatArea`, `ChatInput`, `MessageBubble`, `StreamingIndicator`, `FrameworkSelector`, `ScamperGuide`, `SixHatsGuide`, `TemplateStepsGuide`, `TemplatePicker`, `TemplateCard`, `IdeaBoard`, `IdeaCard`, `CreateIdeaDialog`, `IdeaActions` (`RefineIdeaDialog`), `MindMapView` (`forceColorMode` + adaptive `<Background />` & `<MiniMap />`), `MindMapNodes`, `ExportDialog`, `AccountCard`, `OpenRouterModelsCard`, `BackendStatusBadge`, `settings/page.tsx`, `error.tsx`, `(dashboard)/error.tsx`, and `not-found.tsx`.

### Verification Evidence (After Final Edit)
- **Frontend TypeScript (`npm.cmd run typecheck`):** Passed (`tsc --noEmit`, exit code `0`)
- **Frontend ESLint (`npm.cmd run lint`):** Passed (`eslint`, exit code `0`, 0 errors, 0 warnings)
- **Frontend Gravitas Runner (`verify.py --lang typescript --cmd "npm.cmd test"`):** `11 passed (11)` test files, `36 passed (36)` tests (`VERDICT: PASS`)
- **Frontend Production Build (`npm.cmd run build`):** Compiled in `1009ms`, TypeScript in `2.7s`, generated 8/8 routes cleanly (`exit code 0`).

---

## Post-Phase 12 Theme Hotfix — Segmented Light/Dark Toggle & Clean `.next/dev` Cache Rebuild (2026-12-01)

### Root Cause
Inspecting the live CSS chunk served by the previously running Next.js 16 Turbopack `next dev` process on `:3000` revealed it was still serving stale `.next/dev` cached `:root, .dark { --background: #09090b; --primary: #8b5cf6; ... }` styles from before the Calm Canvas redesign, forcing pages to remain dark purple even when Light mode (`:root`) was active.

### Fix Applied
- **Refined `ThemeToggle.tsx`:** Converted the single-button toggle into an explicit two-segment `Light | Dark` pill (`aria-pressed`, active card highlight, Sun/Moon icons) so the active mode is unambiguous and directly selectable.
- **Cleared `.next` & Restarted Dev Server (`localhost:3000`):** Stopped the stale `next dev` process, purged `.next` (including `.next/dev`), re-ran clean verification + `next build`, and launched a fresh `next dev` server. Confirmed via the served stylesheet that old `#8b5cf6` rules are absent (`HAS_OLD_8b5cf6=False`) and Light (`#f8f6f2`, `#b86843`) + Dark (`#0c0c0b`) variables are both present.

### Verification Evidence (After Final Edit)
- **Frontend TypeScript (`npm.cmd run typecheck`):** Passed (`tsc --noEmit`, exit code `0`)
- **Frontend ESLint (`npm.cmd run lint`):** Passed (`eslint`, exit code `0`)
- **Frontend Gravitas Runner (`verify.py --lang typescript --cmd "npm.cmd test"`):** `11 passed (11)` test files, `36 passed (36)` tests (`VERDICT: PASS`)
- **Frontend Production Build (`npm.cmd run build`):** Compiled in `3.7s`, TypeScript in `3.3s`, generated `8/8` routes cleanly (`exit code 0`).
- **Live Browser Subagent Note:** Attempted live Chrome verification via `browser` subagent, which could not attach because `DevToolsActivePort` remote debugging is disabled in Chrome. Direct inspection of the live `http://localhost:3000/` CSS chunk verified `HAS_f8f6f2=True`, `HAS_b86843=True`, `HAS_0c0c0b=True`, and `HAS_OLD_8b5cf6=False`.

---

## Post-Phase 12 Typography & Font Scale Upgrade — Newsreader + Plus Jakarta Sans (2026-12-01)

### Root Cause & Changes
- **Fixed Global Root Scaling (`frontend/src/app/globals.css`):** Changed `html { font-size: 14px; }` to `font-size: 16px;` so all Tailwind `rem`-based text sizes (`text-xs`, `text-sm`, `text-base`, `text-3xl`, `text-5xl`) render at full legible proportions instead of being scaled down 12.5%.
- **Upgraded Font Pairing (`frontend/src/app/layout.tsx`, `globals.css`):** Replaced narrow single-weight `Instrument Serif` + `Geist` with **Newsreader** (`400`, `500`, `600`, normal + italic) for expressive calm-editorial display headings paired with **Plus Jakarta Sans** (`400`, `500`, `600`, `700`) for clean open UI readability and **Geist Mono** for technical labels/chips.
- **Refined Typographic Hierarchy:** Scaled headings, subtitles, form fields, card prose, and navigation labels across `LandingPage.tsx`, `AuthCardForm.tsx`, `(auth)/layout.tsx`, `Header.tsx`, `ChatArea.tsx`, `ChatInput.tsx`, `MessageBubble.tsx`, `Sidebar.tsx`, and `SessionItem.tsx`.

### Verification Evidence (After Final Edit)
- **Frontend TypeScript (`npm.cmd run typecheck`):** Passed (`tsc --noEmit`, exit code `0`)
- **Frontend ESLint (`npm.cmd run lint`):** Passed (`eslint`, exit code `0`)
- **Frontend Gravitas Runner (`verify.py --lang typescript --cmd "npm.cmd test"`):** `11 passed (11)` test files, `36 passed (36)` tests (`VERDICT: PASS`)
- **Frontend Production Build (`npm.cmd run build`):** Compiled in `4.2s`, TypeScript in `3.7s`, generated `8/8` routes cleanly (`exit code 0`).

---

## Post-Phase 12 Auth Split-Card Redesign — Calm Canvas Showcase (`/login`, `/register`) (2026-12-01)

### Summary
Redesigned the Login and Register pages around a centered two-column split showcase card tailored to IdeaForge's Calm Canvas Light/Dark aesthetic (`Newsreader` + `Plus Jakarta Sans` + copper/terracotta accents):
- **Centered Split Showcase Layout (`frontend/src/app/(auth)/layout.tsx`, `AuthCardForm.tsx`):**
  - Framed a `max-w-5xl` split card (`rounded-3xl border-border bg-card`) directly inside the centered viewport with subtle `.futuristic-grid` atmospheric backdrop.
  - **Left Visual Showcase Panel:** Crafted an original dark warm-charcoal sculptural canvas featuring layered copper/terracotta horizon ridges, a minimal knowledge-constellation SVG, top `IdeaForge` mark + frosted `Back to website` link, and an interactive 3-slide platform highlight carousel (*Capture Raw Sparks*, *Pressure-Test Every Assumption*, *Turn Conversations Into Knowledge Trees*) with clickable progress pills.
  - **Right Auth Form Panel:** Integrated `Sign In | Register` segmented toggle, Light/Dark `ThemeToggle` pill, mixed `Newsreader` italic heading, queued landing-prompt indicator, show/hide password eye toggle, and a bottom 2-column IdeaForge capability strip (*Free OpenRouter* · *Lenses & Mind Map*) in place of placeholder third-party OAuth buttons.
- **Suspense Skeleton Alignment (`LoginForm.tsx`, `RegisterForm.tsx`):** Updated Suspense fallback heights/widths to match the split showcase frame.

### Verification Evidence (After Final Edit)
- **Frontend TypeScript (`npm.cmd run typecheck`):** Passed (`tsc --noEmit`, exit code `0`)
- **Frontend ESLint (`npm.cmd run lint`):** Passed (`eslint`, exit code `0`)
- **Frontend Gravitas Runner (`verify.py --lang typescript --cmd "npm.cmd test"`):** `11 passed (11)` test files, `36 passed (36)` tests (`VERDICT: PASS`)
- **Frontend Production Build (`npm.cmd run build`):** Compiled in `1858ms`, TypeScript in `4.3s`, generated 8/8 routes cleanly (`exit code 0`).


---

## Post-Phase 12 Brand Finalization (`Spur`) & Custom Logo / Favicon System (2026-12-01)

### Summary
Finalized the platform brand name from the temporary working placeholder (`IdeaForge`) to **`Spur`** across the entire workspace and replaced Next.js starter icons with a bespoke geometric **Spur** brand mark & favicon suite:
- **Bespoke Brand Mark (`SpurMark.tsx`, `icon.svg`, `favicon.ico`, `apple-icon.png`, `public/spur-logo.svg`):**
  - Designed an original architectural emblem featuring an open warm-ivory orbital arc surrounding a sculpted 4-point spark inside an obsidian tile (`#151312` with `#d98a63` copper glow/catalyst orb breaking out at 45 degrees).
  - Generated multi-resolution `frontend/src/app/favicon.ico` (`48x48`, `32x32`, `16x16`), `frontend/src/app/apple-icon.png` (`180x180`), vector `frontend/src/app/icon.svg`, and `frontend/public/spur-logo.svg`, and removed unused Next.js template SVGs (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`).
  - Built reusable `<SpurMark />` (`badge`, `accent`, `inline` variants) and integrated it into `Header.tsx`, `LandingPage.tsx` (navbar & footer), `AuthCardForm.tsx`, `DashboardShell.tsx`, and `MessageBubble.tsx`.
- **Workspace-Wide Rename (`IdeaForge` -> `Spur`):**
  - Updated environment defaults & config (`.env`, `.env.example`, `frontend/.env.example`, `frontend/.env.local`, `frontend/next.config.ts`, `frontend/src/lib/constants.ts`, `backend/app/config.py`, `backend/pyproject.toml`).
  - Updated theme storage keys (`spur_theme` with legacy `ideaforge_theme` migration fallback in `layout.tsx` & `ThemeProvider.tsx`), export filename fallbacks (`export_service.py`, `frontend/src/lib/api.ts`), Settings label (`Platform Name`), auth/landing copy (`AuthCardForm.tsx`, `LandingPage.tsx`), tests (`test_config.py`, `api.test.ts`, `export.test.ts`), and docs (`README.md`, `PLAN.md`).

### Verification Evidence (After Final Edit)
- **Backend Checks (`ruff check .`, `alembic check`, `pytest -v`):**
  - `ruff`: `All checks passed!` (exit code `0`)
  - `alembic check`: `No new upgrade operations detected.`
  - `pytest`: `82 passed, 2 warnings in 20.24s`
- **Frontend Checks (`typecheck`, `lint`, `test`, `build`):**
  - `npm.cmd run typecheck`: Passed (exit code `0`)
  - `npm.cmd run lint`: Passed (exit code `0`)
  - `npm.cmd test`: `11` test files, `36/36` tests passed (`VERDICT: PASS`)
  - `npm.cmd run build`: Compiled cleanly (`5.1s` compile, `4.1s` TS), `10/10` static/route entries including `/icon.svg` and `/apple-icon.png`.
- **Live Server Verification (`:3001` & `:3000` restarted cleanly):**
  - `GET http://127.0.0.1:3001/api/health` -> `{"status":"ok","app":"Spur","environment":"development","database":"connected"}`
  - `GET http://localhost:3000/` (`200`), `/login` (`200`), `/register` (`200`), `/icon.svg` (`200`, `983B`), `/apple-icon.png` (`200`, `14576B`), `/favicon.ico` (`200`, `7448B`), `/spur-logo.svg` (`200`, `993B`); confirmed `<title>Spur</title>`, zero rendered `"IdeaForge"` strings, and `SECRET_SCAN_CLEAN`.

---

## Post-Phase 12 Documentation Overhaul — Interactive Spur README, Live Screenshots & Animated Walkthrough GIF (2026-12-01)

### Summary
Authored a visual, interactive showcase [README.md](README.md) tailored for **Spur**, accompanied by real headless Chromium captures of the live application and an optimized animated walkthrough GIF:
- **Real Media Capture (`docs/assets/`):**
  - Captured live `1440×860` desktop screenshots from `http://localhost:3000` (with dev indicators hidden cleanly and temporary `showcase@spur.local` demo records removed right after capture): `landing-light.png`, `landing-dark.png`, `auth-showcase.png`, `chat-studio.png`, `idea-board.png`, and `mindmap-canvas.png`.
  - Assembled `docs/assets/spur-tour.gif` (`960×573`, 24 frames, `3.93 MB`) stepping smoothly through Light/Dark Landing, Split-Card Auth, Chat Home, SCAMPER Chat Studio, Kanban Idea Board, Mind Map, and `Ctrl+K` Quick Jump Command Palette.
- **Interactive & Descriptive `README.md`:**
  - Centered hero banner with `frontend/public/spur-logo.svg`, shield badges, anchor quick-links, and embedded walkthrough GIF.
  - Side-by-side **Warm Alabaster Paper (Light)** vs **Warm Charcoal Obsidian (Dark)** palette gallery.
  - Collapsible `<details>` deep-dive panels for Chat Studio, Idea Board, Spatial Mind Map, Auth Showcase, `.env` template, and REST API routes.
  - Corrected backend template seed command to `python seed.py`, aligned template list with `backend/seed.py`, and added a Mermaid system architecture flowchart.

---

## Post-Phase 12 Sidebar & Chat Management Overhaul — Pin/Rename/Archive/Delete + Bottom Profile & Settings Dock (2026-12-01)

### Summary
Upgraded chat lifecycle management and the workspace sidebar layout based on user feedback:
- **Full Chat Lifecycle Actions (`SessionItem.tsx`, `SessionList.tsx`, `SessionProvider.tsx`, `lib/sessions.ts`, `backend/app/services/session_service.py`):**
  - Added **Pin / Unpin** support (`settings: { pinned: boolean }`) merged non-destructively on `PATCH /api/sessions/{id}`, with stable pinned-first sorting across both backend `list_user_sessions` and frontend `sortSessionsWithPinned`.
  - Grouped pinned chats under a dedicated **Pinned** section above **Recent** chats and made the row management menu (`···`) subtly visible at all times (`opacity-65` -> `100` on hover/open) with larger touch targets (`h-7 w-7`), clearer `text-sm` titles, and comfortable dropdown items for **Pin/Unpin**, **Rename**, **Archive/Unarchive**, and **Delete**.
- **Sidebar Layout & Scale Upgrade (`Sidebar.tsx`, `UserMenu.tsx`, `Header.tsx`, `DashboardShell.tsx`):**
  - Widened the desktop rail (`280px`) and mobile drawer (`288px`), bumped button/input/text sizing (`h-11` primary CTA, `h-9` search box, `py-2.5` 3-tile Studio dock for `Templates` / `Ideas` / `Mind Map`), and replaced Radix `ScrollArea` inside `Sidebar` with native `overflow-y-auto` to eliminate horizontal table-wrapper clipping.
  - Consolidated **Settings** to a single `48×48px` (`h-12 w-12`) button at the very bottom of the sidebar beside the enlarged (`h-12`, `size-9` avatar) `UserMenu` profile trigger, removing the duplicate Settings button and Profile menu from `Header.tsx` and the duplicate Settings link inside `UserMenu`'s popover.

### Verification Evidence (After Final Edit)
- **Backend (`ruff` + `alembic check` + `pytest`):**
  - `ruff check .` -> `All checks passed!`
  - `alembic check` -> `No new upgrade operations detected.`
  - `pytest -v` -> `83 passed, 2 warnings in 11.47s` (includes new `test_session_pinning_orders_pinned_first_and_preserves_settings`)
- **Frontend (`typecheck` + `lint` + `vitest` + `next build`):**
  - `npm.cmd run typecheck` -> exit code `0`
  - `npm.cmd run lint` -> exit code `0`
  - `npm.cmd test` -> `11` test files, `37 passed (37)` tests (includes `isSessionPinned` & `sortSessionsWithPinned` tests)
- **Live Playwright E2E Sidebar Verification (`localhost:3000`):**
  - Verified `totalVisibleSettingsLinks: 1`, `headerSettings: 0`, `headerProfile: 0`, `sidebarWidth: 280`, bottom `settingsHeight: 48`, `profileHeight: 48`
  - Executed live Pin (`PINNED_SECTION_VISIBLE: true`), Rename (`RENAMED_VISIBLE: true`), Archive (`ARCHIVED_VISIBLE: true`), and Delete (`DELETED_GONE: true`), visually confirmed balanced Light/Dark sidebar alignment with zero clipping, and verified `CLEANUP_OK=deleted_showcase_user`.

---

## Post-Phase 12 Complete Visual & Typographic Redesign — Midnight Violet & Daylight Ice UI (2026-12-01)

### Summary
Replaced the warm beige/terracotta editorial styling across the entire Spur platform with a futuristic, geometric **Midnight Obsidian + Kinetic Electric Violet** (dark) and **Daylight Ice + Indigo Violet** (light) design system inspired by the user's Stitch reference while built specifically around Spur's multi-lens workflow:
- **Typography & Global Design Tokens (`layout.tsx`, `globals.css`, `ThemeProvider.tsx`, `AppearanceCard.tsx`):**
  - Replaced `Newsreader` serif with bold geometric **`Space Grotesk`** display typography (`--font-display`) paired with `Plus Jakarta Sans` UI prose and `Geist Mono` telemetry chips, dropping serif/italic headings across every page, card, modal, and error view.
  - Updated Light (`#f7f8fc` porcelain, `#6d28d9` violet primary) and Dark (`#07070c` obsidian, `#7c3aed` electric violet primary, `.spur-gradient-text`, radial violet-cyan aurora washes) CSS tokens and set Dark Obsidian as the default initial theme while retaining full `Light | Dark` switching.
- **Re-Tinted Brand Emblem & Favicons (`SpurMark.tsx`, `icon.svg`, `favicon.ico`, `apple-icon.png`, `public/spur-logo.svg`):**
  - Updated the bespoke orbital-spark emblem to Midnight Obsidian (`#0c0c14`), Crisp Snow (`#f4f5fa`), and Luminous Violet (`#a78bfa`) with radial violet glow.
- **Flagship Landing Page & Embedded Interactive Preview (`LandingPage.tsx`, `WorkspacePreviewWindow.tsx`):**
  - Built an interactive macOS-framed **Product Wedge Studio** preview window directly below the Hero CTAs (`Think in Parallel. Spark in Seconds.`), allowing visitors to switch cognitive lenses (`SCAMPER`, `Six Hats`, `Freeform`, `Idea Shower`), toggle live surfaces (`Chat Studio`, `Idea Board`, `Mind Map`), and launch prompts directly into `/register` or `/chat`.
  - Added a verified 4-column specs strip (`$0 / $0`, `4 Lenses`, `7 Presets`, `3 Exports`), a 3-card interactive Bento Cognitive Architecture section (`Frameworks`, `Multi-Surface Output`, `Real-Time Extraction & Refinement Lineage`), and a glowing CTA banner.
- **Auth Showcase & Full Workspace Alignment (`AuthCardForm.tsx`, `ChatArea.tsx`, `Header.tsx`, `IdeaBoard.tsx`, `IdeaCard.tsx`, `MindMapView.tsx`, `MindMapNodes.tsx`, `TemplateCard.tsx`, `TemplatePicker.tsx`, `ExportDialog.tsx`):**
  - Redesigned the split auth showcase panel to a deep violet-cyan aurora constellation canvas and unified typography, colors, MiniMap nodes, and studio headers across every workspace view.

### Verification Evidence (After Final Edit)
- **Frontend Checks (`npm.cmd run typecheck`, `lint`, `test`, `build`):**
  - `tsc --noEmit` -> exit `0`; `eslint` -> exit `0`
  - `vitest run` -> `11` files, `37 passed (37)`
  - `next build` (after purging `.next`) -> compiled cleanly in `7.9s`, TypeScript in `6.9s`, `10/10` static/dynamic routes generated (`exit code 0`).
- **Live Playwright Visual Verification (`1440×880` Chromium across Light & Dark):**
  - Inspected `Landing` (Dark full-page + hero, Light hero), `Register` split showcase (Dark), `Chat Home` (Dark), `Chat Studio` (Dark & Light), `Idea Board` (Dark), and `Mind Map` (Dark) with zero legacy serif/terracotta leftovers and clean alignment across all views (`CLEANUP_OK=deleted_showcase_user`).

---

## Post-Phase 12 Workspace Expansion & Chrome Decluttering — Focus Chat Mode + Consolidated Settings (2026-12-01)

### Summary
Expanded the main chat canvas to utilize horizontal viewport space cleanly and relocated infrequent controls and telemetry badges from active chat views into **Settings**:
- **Wider Chat Workspace (`ChatArea.tsx`, `ChatWorkspace.tsx`, `ScamperGuide.tsx`, `SixHatsGuide.tsx`, `TemplateStepsGuide.tsx`):**
  - Expanded active message stream, docked composer, and framework/template guide bars from `max-w-3xl` to **`max-w-5xl`** (`px-4 sm:px-8`), and widened the empty hero state from `max-w-2xl` to **`max-w-4xl`**.
- **Decluttered Header, Composer, Workspace Bar & Message Cards (`Header.tsx`, `FrameworkSelector.tsx`, `ChatInput.tsx`, `MessageBubble.tsx`, `StreamingIndicator.tsx`):**
  - Removed `ModelSelector` and `ThemeToggle` from `Header.tsx`, leaving only brand navigation and `Quick Jump Ctrl+K`.
  - Removed the `Auto-extract: On/Off` pill from `SessionWorkspaceBar` and streamlined `FrameworkSelector` to a compact single-line label button.
  - Removed the redundant hero eyebrow status badge in `ChatArea`, removed `● auto` / `● Free: auto` readouts from `ChatInput`, and hid raw OpenRouter vendor model IDs on `MessageBubble` / `StreamingIndicator` by default.
- **Consolidated Workspace Settings (`ModelProvider.tsx`, `ChatPreferencesCard.tsx`, `OpenRouterModelsCard.tsx`, `ModelSelector.tsx`, `settings/page.tsx`):**
  - Persisted `selectedModel` (`spur_selected_model`), `autoExtract` (`spur_auto_extract`), and `showModelDetails` (`spur_show_model_details`) inside `ModelProvider` and surfaced them in a dedicated `ChatPreferencesCard` alongside click-to-select model cards inside `OpenRouterModelsCard`.

### Verification Evidence (After Final Edit)
- **Frontend Checks:** `npm.cmd run typecheck` (exit `0`), `npm.cmd run lint` (exit `0`), `npm.cmd test` (`11` files, `37 passed`), and clean `npm.cmd run build` (`10/10` routes).
- **Visual Playwright Verification (`1440×880`):** Inspected expanded Chat Home, active SCAMPER Chat Studio (`max-w-5xl`), and consolidated `/settings` page with zero console errors and clean temporary showcase user cleanup (`CLEANUP_OK=deleted_showcase_user`).


---

## Post-Phase 12 Flagship Obsidian Monochrome Redesign — Minimal Chrome & Quiet Presence (2026-12-01)

### Summary
Refined the entire Spur experience into a quiet, commanding **Matte Obsidian Monochrome** interface (with crisp **Daylight Minimal** light mode parity) modeled after flagship ChatGPT / Claude workspaces without neon violet noise, boxy AI cards, or stacked headers:
- **Matte Obsidian Tokens & Re-Tinted Marks (`globals.css`, `SpurMark.tsx`, `icon.svg`, `favicon.ico`, `apple-icon.png`, `public/spur-logo.svg`):**
  - Replaced violet-tinted surfaces and `#7c3aed` purple buttons with neutral charcoal-obsidian (`#0f0f12` canvas, `#09090b` full-height sidebar rail, `#17171c` sculpted composer) paired with crisp monochrome primary CTAs (`#f4f4f6` snow white in dark mode; `#0d0d12` ink in light mode) and muted periwinkle accent (`#a5b4fc`) reserved strictly for subtle pin/focus cues.
- **Full-Height Rail & Single Workspace Bar (`DashboardShell.tsx`, `Sidebar.tsx`, `SessionWorkspaceBar.tsx`, `WorkspaceTopEdge.tsx`; removed `Header.tsx`):**
  - Moved `<SpurMark />` + `Spur` branding into the top of the `276px` full-height sidebar above `+ New Brainstorm` and deleted the legacy stacked `Header.tsx` bar above active sessions.
  - Integrated mobile sidebar sheet trigger and `Quick Jump Ctrl+K` directly into `SessionWorkspaceBar` on active sessions and created `WorkspaceTopEdge` for `/chat` and `/settings`, while keeping the single `48×48px` Settings button docked exclusively alongside the `h-12` user profile menu at the bottom of the sidebar.
- **Unboxed Prose, Quiet Composer & Clean Surfaces (`MessageBubble.tsx`, `ChatArea.tsx`, `ChatInput.tsx`, `ScamperGuide.tsx`, `SixHatsGuide.tsx`, `TemplateStepsGuide.tsx`, `FrameworkSelector.tsx`, `CommandPalette.tsx`, `LandingPage.tsx`, `AuthCardForm.tsx`, `AppearanceCard.tsx`):**
  - Removed the bordered card box around assistant responses so AI replies stream directly onto the canvas (`text-[15.5px] leading-[1.72]`), paired with matte rounded-3xl user prompt capsules.
  - Replaced `.futuristic-grid` wallpapers, purple glow shadows (`rgba(124,58,237,...)`), and purple gradients across hero/auth views with quiet monochrome surfaces, `dark:bg-transparent` flush inputs inside `ChatInput` / `CommandPalette`, and non-overlapping `ESC` / close button spacing.

### Verification Evidence (After Final Code Edit)
- **Backend (`pytest`):** `.venv\Scripts\pytest.exe -q` -> `83 passed, 2 warnings in 58.95s`
- **Frontend (`typecheck`, `lint`, `vitest`, `next build`):**
  - `npm.cmd run typecheck` -> exit `0`; `npm.cmd run lint` -> exit `0`
  - `npm.cmd test` -> `11` test files, `37 passed (37)`
  - `npm.cmd run build` (after purging `.next`) -> compiled in `42s`, TypeScript in `9.5s`, `10/10` static/dynamic routes generated (`exit code 0`)
- **Live Playwright Visual Inspection (`http://localhost:3000`):**
  - Captured and visually inspected Desktop Dark (`1440×880`), Desktop Light, Command Palette (`Ctrl+K`), Login Split Showcase, Active SCAMPER Chat Studio, Consolidated Settings, and Mobile (`390×844`) views; verified zero leftover secrets via `git grep` and clean demo data removal (`CLEANUP_OK=deleted_showcase_user`).
