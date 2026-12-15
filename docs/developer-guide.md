# TranscriptAI: Developer Guide

Written for: developers working on TranscriptAI. Notes on how the repo is set up, how the database changes, how to deploy, and how each app is built. Items marked **Open** still need a team decision.

**Snapshot date:** 2026-12-11

---

## 1. Repository Map

| Path | What it is | Status |
|---|---|---|
| `nodejs-service/` | NestJS API (transcript, translation, AI, users, auth, history, admin, support, feedback) | Main backend |
| `fe/` | Next.js 16 public website (App Router, TypeScript, Tailwind CSS v4) | Main frontend |
| `admin-transcriptai/` | React + TypeScript + Vite admin website | Admin frontend |
| `agentive-py-service/` | FastAPI customer-service agent | Separate; will be split out later. Not covered here. |
| `CLAUDE.md` | Project rules for AI-assisted development | Section 9 is out of date |

**Known stale docs:**
- `nodejs-service/README.md` and `CLAUDE.md` refer to `PRODUCT.md` at the root, plus `service/` and `db/`, which are not at the repo root now.
- `fe/staging_deployment.md` is a planning checklist that says the backend is FastAPI. The product backend is NestJS.
- `nodejs-service/transcriptai-db-fly/readme.md` uses `npm run create:admin` and `npm run migrate`. The real scripts are `admin:create` and `migration:run`.
- `admin-transcriptai/README.md` is still the Vite template text.

---

## 2. Migration Guide

The Node.js service owns the database schema. Migrations are TypeORM classes in `nodejs-service/src/database/migrations/`, numbered `0001` to `0017`. Some were ported from the earlier Alembic history (for example `0011` and `0012`), and their file headers say so.

### 2.1 Commands (run from `nodejs-service/`)

| Command | What it does |
|---|---|
| `npm run build` | Compile to `dist/`. Migration commands run from the built output. |
| `npm run migration:status` | List migrations and whether each is applied |
| `npm run migration:run` | Apply every pending migration |
| `npm run migration:revert` | Undo the last applied migration |

Connection values come from the `DB_*` variables in `.env` (see section 5.3).

### 2.2 Adding a new migration

1. Create the next number, for example `0018-short-name.ts`, in `src/database/migrations/`.
2. Export a class that implements `MigrationInterface`, with `up` and `down` methods. Use raw SQL like the existing files.
3. Register the class in `src/database/migrations/index.ts`.
4. Run `npm run build`, then `npm run migration:run` against your local database.
5. Run `npm run migration:revert` once to check that `down` works, then run it again.

Do not edit a migration that has already run on staging or production. Add a new one.

### 2.3 Environments

- **Local:** a MySQL 8 container. The `DB_PORT` default for the dev container is 3307 (see `.env.example`).
- **Fly.io database (`transcriptai-db`):** see `nodejs-service/transcriptai-db-fly/readme.md`. Open a proxy with `fly proxy 3309:3306 -a transcriptai-db`, then run the migration command against it.

### 2.4 Seeds

- `npm run seed` loads mock data. It refuses to run against a non-local database (`assert-local`).
- `npm run seed:staging` loads staging data (`assert-staging`).
- `npm run admin:create` creates an admin account.

---

## 3. Node.js Service Guide (`nodejs-service/`)

### 3.1 Stack

- NestJS with Express, TypeORM with MySQL 8 (`mysql2`), Swagger (`@nestjs/swagger`), JWT (`@nestjs/jwt`)
- AI: OpenAI SDK, configurable base URL (for example DeepSeek later)
- Translation: `google-translate-api-x`
- Video metadata and captions: `youtube-dl-exec` (yt-dlp)
- Tests: Vitest. Lint: oxlint. Format: Prettier.

### 3.2 Modules and Routes

| Module | Route prefix | Notes |
|---|---|---|
| auth | `/auth` | `register`, `login`, `logout`, `refresh` |
| users | `/users` | `GET /users/me`, `PATCH /users/me` |
| transcript | `/videos/transcript` | `GET` (URL or ID, guests allowed), `GET /translate` (no guard), `POST /review` |
| history | `/videos/history` | Video history |
| ai | `/ai` | Create and list AI results. Plan and limit checks run here. |
| support | `/support` | Saves support chat conversations |
| feedback | `/feedback` | Feedback submissions from guests and users |
| admin | `/admin` | Plan changes and plan history. Requires the admin role. |
| jobs | (no route) | Job entities exist; background processing is not built |
| collections | (no route) | Entities only; not built |

Guest requests send the browser's guest token in the `x-guest-session` header.

Plan rules are in `src/users/functions/plan-rules.ts`. AI limit enforcement is in `src/ai/ai.service.ts`. See `docs/product.md` section 6.

### 3.3 Scripts

| Script | Purpose |
|---|---|
| `npm run start:dev` | Run with watch mode |
| `npm run build` / `npm run start:prod` | Build and run `dist/main.js` |
| `npm test` | Unit tests (Vitest) |
| `npm run test:watch` | Unit tests in watch mode |
| `npm run test:cov` | Unit tests with coverage |
| `npm run test:db` | Database tests (need the local database) |
| `npm run test:live` | Live tests against YouTube and AI providers. Keep separate; these can cost money. |
| `npm run test:e2e` | End-to-end tests |
| `npm run lint` | oxlint with type checks |
| `npm run format` | Prettier on `src/` and `test/` |

### 3.4 Environment Variables

Copy `.env.example` to `.env`. Never commit `.env`. Names only are listed here; values are in the team's secret store.

| Variable | Required | Purpose |
|---|---|---|
| `PORT` | Yes (default 3001 in code) | HTTP port |
| `API_KEY` | Yes, 32+ characters | Shared secret for the frontend's server. Never expose it to the browser. |
| `CORS_ORIGINS` | Yes | Comma-separated allowed browser origins |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Yes | MySQL connection. Local dev container uses port 3307. |
| `DB_SSL` | Staging and production | Set to `true` on Fly |
| `JWT_SECRET` | Yes, 32+ characters, different from `API_KEY` | Signs login tokens. Changing it logs everyone out. |
| `AI_API_KEY` | For AI features | Provider key. Without it, AI returns "AI features are not set up yet." |
| `AI_MODEL` | No | Model name. Code default `gpt-6-luna`. |
| `AI_BASE_URL` | No | Only for another OpenAI-compatible provider (for example DeepSeek) |
| `AI_JSON_MODE` | No | Must be one of the allowed JSON modes; any other value is rejected with an error |
| `YT_DLP_COOKIES_FILE` | No | Netscape cookies file for yt-dlp when YouTube asks for a bot check. Use a throwaway account. Local development. |
| `YT_DLP_COOKIES_B64` | No | Base64 of the same cookies file, for Fly. Decoded to `/tmp/yt-dlp-cookies.txt` at startup. Set as a Fly secret. Do not set together with `YT_DLP_COOKIES_FILE`. |
| `YOUTUBE_DL_SKIP_PYTHON_CHECK` | No | Skips the Python check for yt-dlp |
| `AI_DAILY_LIMIT` | **Not used** | Listed in `.env.example`, but no code reads it. Open decision (see `docs/product.md` section 10). |

### 3.5 Running Locally

1. Start the MySQL 8 dev container and set the `DB_*` values.
2. `npm install`
3. `npm run migration:run`
4. `npm run start:dev`
5. Check that the API is up on the `PORT` value.

---

### 3.6 Plans and Pro Setup (ready 2026-12-15)

- **Plan rules:** `src/users/functions/plan-rules.ts`. Plan values are `free`, `pro_monthly` (Pro 1-Month) and `pro_yearly` (Pro 1-Year), stored in `users.plan` and `user_plan_changes` (migration 0019).
- **Pro lengths:** `PRO_DAYS` in `plan-rules.ts`: `pro_monthly` 31 days, `pro_yearly` 365 days. These match `docs/subscription-plans.md` section 6.1.
- **AI limits:** `AI_LIMITS` in `plan-rules.ts` is guest 10, free 30, pro 100, per AI feature. Each feature has its own count and 24-hour window, kept in `ai_usage_logs` (`ai-usage.repository.ts` filters by `feature`). No migration was needed. The limit message comes from `ai.service.ts`.
- **Setting Pro:** an admin sets the plan through `/admin` (admin role required), or on the Users page of the admin website. Set Pro only after the payment is confirmed (`docs/product.md` section 6.5).
- **Prices shown to customers:** `fe/src/data/pricing.ts` (plans) and `fe/src/data/payment.ts` (payment page). Keep both in line with `docs/subscription-plans.md` section 6.1.
- **Payment page:** `fe/src/app/payment/`. It needs `PAYMENT_WALLET_ADDRESS` (section 5.1) and a signed-in user with a name.

---

## 4. Deployment Guide

The hosting platform is **Fly.io** (decided 2026-12-11).

### 4.1 Fly.io (config in the repo)

- **API app:** `nodejs-service/fly.toml`, app name `transcriptai-api`, region `sin`. Built from `nodejs-service/Dockerfile` (Node 22 Alpine, runs `node dist/main.js`, exposes port 3001).
- **Database app:** `transcriptai-db`, reached from the API as `transcriptai-db.internal` on port 3306, with `DB_SSL=true`.
- **Allowed origins** in `fly.toml`: `transcriptai.dev` and `admin.transcriptai.dev`.
- **Machine:** shared CPU, 512 MB, scales to zero when idle.
- Secrets (`API_KEY`, `JWT_SECRET`, `DB_PASSWORD`, `AI_API_KEY`) are set on Fly as secrets, not in `fly.toml`.
- Migrations and admin creation: see sections 2.3 and 2.4.

### 4.2 Frontend and admin

- **Website (`fe/`):** not yet deployed. `fe/staging_deployment.md` is a planning checklist (status: Planning). Its backend section is out of date.
- **Admin (`admin-transcriptai/`):** a static Vite build. It calls the API at `VITE_API_BASE_URL` (default `/api`), so the host must proxy `/api` to the Node.js service, or set the variable at build time.

### 4.4 Checklist before any deploy

- [ ] Migrations applied to the target database (`migration:status` shows none pending)
- [ ] `API_KEY`, `JWT_SECRET`, `DB_PASSWORD`, `AI_API_KEY` set in the host's secret store
- [ ] `CORS_ORIGINS` lists the real website and admin origins
- [ ] Admin account created (`admin:create`)
- [ ] Health and a sample transcript request work
- [ ] AI key is set only if AI calls are approved (each call costs money)
- [x] `AI_LIMITS` in `plan-rules.ts` and the per-feature counting match the decided limits (section 3.6)
- [ ] `PAYMENT_WALLET_ADDRESS` is set for the website on the target host, and the wallet address is the one the team approved
- [ ] Pricing shown on the website matches `docs/subscription-plans.md` section 6.1

---

## 5. Frontend Guide

### 5.1 Public website (`fe/`)

- **Stack:** Next.js 16 (App Router), TypeScript, Tailwind CSS v4 with tokens from `fe/src/app/globals.css`, lucide-react icons.
- **Fonts:** Geist for Latin text, Pyidaungsu 2.5.3 (Regular and Bold, self-hosted) for Burmese.
- **Design:** `fe/DESIGN.md` is the source for the homepage and the transcript workspace. `fe/CLAUDE.md` holds frontend rules.
- **Layout:** `src/app/` (routes), `src/components/` (`home`, `layout`, `transcript`, `auth`, `ui`), `src/data/` (static content), `src/lib/`, `src/types/`.
- **Server routes:** `src/app/api/support/` proxies to the agent service. Browser code does not hold the agent key.
- **Scripts:** `npm run dev` (port 3000), `npm run build`, `npm run start`, `npm run lint`, `npm run test:e2e` (Playwright).
- **Typecheck:** run `npx tsc --noEmit` after a build, so the generated route types exist.

**Environment variables (names only):**

| Variable | Purpose |
|---|---|
| `API_URL` | Node.js service base URL (server side) |
| `API_KEY` | Shared secret for the Node.js service. Server only. |
| `AGENT_API_URL` | Agent service base URL. Required for the support chat. |
| `AGENT_API_KEY` | Agent service key. Server only. |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Analytics ID. Public by design. |
| `PAYMENT_WALLET_ADDRESS` | USDT (TRC20, TRON) wallet address shown on the payment page. Server side only (read in `src/app/payment/page.tsx`). Change it here, not in code. |

The support email is in `fe/src/data/contact.ts`, not in an environment variable.

Never put a secret in a `NEXT_PUBLIC_` variable.

### 5.2 Admin website (`admin-transcriptai/`)

- **Stack:** React, TypeScript, Vite, Oxlint.
- **Scripts:** `npm run dev`, `npm run build` (type-check then Vite build), `npm run lint`, `npm run preview`.
- **API:** `src/lib/apiClient.ts` and `src/api/adminQueries.ts`. Base URL from `VITE_API_BASE_URL`, default `/api`.
- **Mock data:** `src/mocks/` (handlers for offline development). Make sure mocks are off in production builds.
- **Pages:** Dashboard (analytics), Users (search, plan change with a note, plan history), AI usage (summary and per-call detail). Other pages are under `src/pages/`.
- **Who can use it:** admin accounts only. The API checks the admin role on every admin request.

---

## 6. Open Items for This Guide

1. Decide whether `AI_DAILY_LIMIT` is built or removed from `.env.example`. **Open**
2. Rewrite `fe/staging_deployment.md` for the NestJS backend and Fly.io. **Open**
3. Fix the stale commands in `transcriptai-db-fly/readme.md` and the Vite template text in `admin-transcriptai/README.md`. **Open**
4. Decide where the website and admin are hosted on Fly.io (not yet in the repo). **Open**
5. ~~Change `AI_LIMITS` and the per-feature AI counting in the code to the decided limits.~~ **Done 2026-12-15** (`docs/product.md` section 9). Run the live DB test `test/ai-usage.db-spec.ts` against a local database before deploy.
6. Confirm who approves Pro payments outside working hours (`docs/product.md` section 10, item 9). **Open**
