# TranscriptAI: Product Stage Record

Written for: the team, as a snapshot of the product's current stage before features are adjusted.

Snapshot date: 2026-12-08. Based on the repository state on branch `feature/be-database` (latest commit `57752e1`). Items marked **Unclear** need confirmation from the team.

---

## 1. What the Product Is

- **Name:** TranscriptAI
- **Tagline:** Watch Less. Understand More.
- **Category:** AI video understanding platform
- **Purpose:** Help users understand long YouTube videos quickly, through transcripts, translation, AI summaries, key insights, and structured notes.
- **Core principle:** The goal is understanding, not just downloading transcripts. (Source: `PRODUCT.md` section 6)

## 2. Target Users

- Students and learners
- Developers and technology professionals
- Professionals and researchers
- Content creators

(Source: `PRODUCT.md` section 4)

## 3. Current Stage (Summary)

TranscriptAI is a working prototype with a visible frontend and a partially built backend. It is not yet launched.

| Area | Stage | Notes |
|---|---|---|
| Frontend (`fe/`) | Functional UI, pages built | Homepage, transcript workspace, library, auth, profile, account, contact. Some content is static. |
| Node.js API (`nodejs-service/`) | Functional endpoints | Auth, users, videos, transcript, AI, and history modules exist. |
| Python backend (`service/`) | Foundation and prototypes | FastAPI app with a health route. Transcript and translation logic exists as flat prototype modules. |
| Database (`db/`) | Designed, partly implemented | 10-table MySQL design. Alembic migrations exist in `service/`. |
| AI features | Integrated | OpenAI generator is wired in; a Claude generator also exists. |
| Deployment | Not in place | No production hosting is configured in the repo. |
| Plans | Planned (Phase 1) | Every new account starts on **Free**. An admin website sets accounts to **Pro**. No payment yet. See `docs/subscription-plans.md`. |
| Billing | None | No payment in Phase 1. Staging has no billing or usage limits per `CLAUDE.md`. |

**Unclear:** Which backend serves the frontend in development. `CLAUDE.md` describes the FastAPI service as the planned backend, but `nodejs-service/` contains a NestJS API with overlapping endpoints. Memory notes say NestJS shares the Python database and Alembic owns the schema. Confirm the intended architecture before adding features.

## 4. Features

### 4.1 Available in the Frontend

| Feature | Where | Notes |
|---|---|---|
| YouTube URL input | Homepage (`UrlInput`) | Paste a URL and select **Get Transcript & Summary** |
| Hero, feature highlights, how it works, use cases | Homepage | Mostly static content from `fe/src/data/` |
| AI features section | Homepage (`AiFeaturesSection`) | Describes AI capabilities |
| FAQ | Homepage (`FaqSection`) | Six entries, English and Burmese |
| Transcript workspace | `/transcript/[videoId]` | Transcript panel, video actions, speaker turns, language selection |
| AI studio | Transcript page (`AiStudioPanel`) | Generates AI output from the transcript |
| Output language select | Transcript page | Choose output language |
| Library | `/library` | Saved videos |
| Registration and login | `/register`, `/login` | Auth form |
| Profile and account | `/profile`, `/account` | Profile form and account menu |
| Contact | `/contact` | Shows support email |
| Support chat widget | All pages (`SupportChat`) | The website asks the customer-service agent and keeps the chat on the page. Closing the panel keeps the chat. "New chat" or leaving the website saves the chat to the API under the user or guest. A new visit starts a new chat. Needs `AGENT_API_URL` in the website's env. |
| Language switch | Navbar | English and Burmese |

### 4.2 Available in the Backend (Node.js API)

| Method and path | Module | Purpose |
|---|---|---|
| `POST /auth/register` | auth | Create account |
| `POST /auth/login` | auth | Sign in |
| `POST /auth/logout` | auth | Sign out |
| `POST /auth/refresh` | auth | Refresh session |
| `GET /users/me` | users | Current user |
| `PATCH /users/me` | users | Update current user |
| `GET /videos/history` | videos | Video history |
| `GET /videos/transcript` | transcript | Get transcript (YouTube URL or ID) |
| `GET /videos/transcript/translate` | transcript | Translate transcript |
| `POST /ai` and related `GET /ai` routes | ai | Generate AI output and list results |

**Unclear:** The exact request and response shapes, and whether the `/videos/transcript` routes are the ones the frontend calls. Confirm against the controllers before writing customer-facing docs.

### 4.3 Available in the Python Backend (`service/`)

- `GET /api/v1/health` (FastAPI, the only routed endpoint found)
- Prototype modules at `service/`:
  - `transcript_service.py`: video ID extraction, metadata, English transcript extraction, JSON3 parsing
  - `translate.py`: earlier combined prototype
  - `eng_to_bm.py`: English to Burmese translation
  - `myanmar_text.py`: Burmese text handling
  - `video_service.py`: video handling
- Database layer: models, repositories, and Alembic migrations for transcripts, extractions, jobs, guests, selections, and lifecycle

### 4.4 Designed but Not Yet Built or Not Confirmed

| Feature | Status | Source |
|---|---|---|
| Personal collections (registered users) | Designed | `db/db-design.md`, `PRODUCT.md` |
| Permanent history for registered users | Designed, partly in `videos/history` | `db/db-design.md` |
| Guest history with 7-day inactivity retention | Designed | `db/db-design.md` |
| Transcript versions and reuse or refresh choice | Designed | `db/db-design.md`, `CLAUDE.md` |
| Background processing jobs | Designed (`jobs` entities exist) | `db/db-design.md` |
| Search | Planned | `CLAUDE.md` (`search_service.py`) |
| Customer-service agent | Built; needs the agent server configured (`AGENT_API_URL` in `fe/.env`) | `SupportChat.tsx`, `fe/src/lib/agent-api.ts`, `nodejs-service/src/support/`, `db/db-design.md` §4.13 |
| Guest, Free, and Pro plans with AI limits per 24-hour window (10 / 10 / 50) and 30-day Pro period | Approved, not yet in code (see daily limit code, default 20) | `docs/subscription-plans.md` |
| Admin website to manage plans (Free or Pro) | Planned (Phase 1) | `docs/subscription-plans.md` section 4 |
| Admin plan change log | Planned (Phase 1) | `docs/subscription-plans.md` section 3 |
| Self-service payment for Pro | Later phase | `docs/subscription-plans.md` section 6 |
| Premium plans with concurrent requests | Future | `CLAUDE.md` |

## 5. Current Rules and Limits

- **Platform:** YouTube only. Other video platforms are future work.
- **Transcript language:** English only is stored. Videos without English captions return a clear error.
- **Captions:** Manual English tracks are preferred over automatic ones. Only JSON3 caption format is supported.
- **No audio transcription:** Whisper is not supported in the MVP.
- **Concurrency:** One active processing request per user or guest in the MVP.
- **Translation:** English to Burmese is a secondary feature.
- **Retention:** Registered users keep history permanently. Guests keep history for 7 days of inactivity.
- **Plans and limits:** Guest and Free accounts get 10 AI summaries per 24-hour window. Pro accounts (admin-assigned for 30 days, renewed only by an admin) get 50 AI requests per 24-hour window, shared across all AI features. Cached requests do not count. The same rules apply in staging. No payment. See `docs/subscription-plans.md`.

(Sources: `CLAUDE.md` section 4, `PRODUCT.md` section 7)

## 6. AI Features

- **MVP AI outputs:** Automatic summary, key insights, clean transcript, structured notes. (`PRODUCT.md` section 7)
- **Provider:** OpenAI is the configured provider (`AI_MODEL` setting in `nodejs-service/src/ai/ai.module.ts`). A Claude generator also exists in the code. (Memory notes: provider should stay swappable.)
- **Cost:** OpenAI calls are counted. Live calls need approval before testing.
- **Unclear:** Which provider is the production default, and whether the Claude generator is still in use.

## 7. Languages

- **UI:** English and Burmese (`fe/src/data/i18n.ts`, `homepage.my.ts`, `auth.my.ts`)
- **Transcript:** English only in storage
- **Translation output:** Burmese (secondary feature)

## 8. Known Gaps

1. Backend architecture is not settled (FastAPI vs. NestJS, or both).
2. Frontend homepage content is partly static typed data, not from the backend.
3. Support chat needs the agent server to be configured. Decided: guests and signed-in users can chat; chat messages do not count toward the AI limit; chats are kept indefinitely and deleted only with their owner; users cannot see past chats. Still open: the retention period.
4. Collections, search, and transcript versioning are designed but not confirmed as implemented.
5. Burmese translation quality is not reviewed.
6. No deployment, monitoring, or production environment configuration in the repo.
7. Test coverage status is not recorded here. Confirm with the team.
8. `CLAUDE.md` section 9 (repository state) is out of date. It says there is no backend and no FastAPI app, but both exist now.

## 9. Open Decisions

- Confirm the single backend that the frontend will call.
- Decide the production AI provider and whether to keep the Claude generator.
- Confirm the exact MVP feature list before adding new ones.
- Decide whether collections and search are in the next release.
- Decide what the pricing page says before launch.
- Decide who can be an admin and how the first admin account is created.
- Guest AI limits are counted per browser session (cookie), approved. Still to do: the guest session cleanup job (7 days without a visit) and the website UI for the 403 and 429 messages.
- Decide when self-service payment is added, and which provider to use.

## 10. Source Files Used

- `PRODUCT.md`
- `CLAUDE.md`
- `README.md`
- `db/db-design.md`, `db/DESIGN.md`
- `fe/DESIGN.md`, `fe/src/components/`, `fe/src/app/`, `fe/src/data/`
- `nodejs-service/src/` (controllers and modules)
- `service/readme.md`, `service/app/`, `service/*.py`
- Git history on `feature/be-database`
