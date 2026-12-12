# TranscriptAI: Product Current Stage

Written for: the team. A snapshot of what the product does today, what is in the MVP, and what is still open.

**Version:** v1 (stable baseline)
**Snapshot date:** 2026-12-11
**Based on:** the repository code (branch `feature/be-database`, latest commit `57752e1`) and team decisions of 2026-12-11. Where the code is the source of truth, this document follows the code.

Items marked **Open** still need a team decision.

---

## 1. What the Product Is

- **Name:** TranscriptAI
- **Tagline:** Watch Less. Understand More.
- **Category:** AI video understanding platform
- **Purpose:** Help users understand long YouTube videos quickly through transcripts, translation, AI summaries, key insights, clean transcripts, and structured notes.
- **Core principle:** The goal is understanding, not just downloading transcripts.

## 2. Target Users

- Students and learners
- Developers and technology professionals
- Professionals and researchers
- Content creators

## 3. MVP Scope (Approved 2026-12-11)

The MVP is the feature set the current code provides. The team approves this list as is.

| # | Feature | Who can use it |
|---|---|---|
| 1 | YouTube transcript extraction (any caption language; manual captions preferred; JSON3 only) | All |
| 2 | Transcript workspace: speaker turns, timestamps, copy, language selection | All |
| 3 | AI summary | All (limited by plan) |
| 4 | Clean transcript (AI) | Free and Pro |
| 5 | Key insights (AI) | Free and Pro |
| 6 | Structured notes (AI) | Pro only |
| 7 | Transcript translation to Burmese or English | All (not counted toward the AI limit) |
| 8 | Library and video history | All (see section 6 for retention) |
| 9 | Register, log in, profile, account | Registered users |
| 10 | Support chat with the customer-service agent | Guests and registered users |
| 11 | Plan management by admin (set Free or Pro, plan history) | Admins |
| 12 | English and Burmese UI | All |

**Not in MVP (later):** personal collections (Pro), search, self-service payment, concurrent requests (Premium), audio transcription (Whisper), non-YouTube platforms, a fallback for videos without captions.

## 4. Current Stage (Summary)

TranscriptAI is a working prototype. It is not yet launched.

| Area | Stage | Notes |
|---|---|---|
| Frontend (`fe/`) | Functional, pages built | Homepage, transcript workspace, library, auth, profile, account, contact. Some homepage content is static. |
| Node.js service (`nodejs-service/`) | Functional | Transcript, translation, AI, history, users, auth, admin, support feedback. |
| Admin website (`admin-transcriptai/`) | Built (plan management and analytics pages) | Uses mock data in development. |
| Chrome extension (`transcriptai-extension/`) | Planned; plan written, not started | React. Shows transcript and AI summary on YouTube pages. Not in the MVP until decided. See `transcriptai-extension/docs/development-plan.md`. |
| Agent service (`agentive-py-service/`) | Separate; to be split out later | Powers the support chat. Not covered by this document. |
| Database | Migrated (17 migrations) | MySQL 8. Schema is managed by the Node.js service. |
| AI provider | OpenAI | Decided for now. The provider stays swappable; DeepSeek may be added later. |
| Deployment | Not launched | Hosting: Fly.io (decided 2026-12-11). See the developer guide. |
| Billing | None | No payment in Phase 1. |

## 5. Service Responsibilities (Decided)

| Service | Owns |
|---|---|
| **Node.js (NestJS, `nodejs-service/`)** | Transcript extraction, translation, AI summary, clean transcript, key insights, structured notes, plan and limit checks, users, auth, history, admin. |
| **Agent service (FastAPI, `agentive-py-service/`)** | The customer-service agent for the support chat. Will become a separate service. |

## 6. Plans and Limits (As Built in Code)

This section follows the code. The approved plan document, `docs/subscription-plans.md`, still has the older values. Section 9 lists the differences.

| | Guest | Free (registered) | Pro (registered) |
|---|---|---|---|
| How the plan is set | No account | Default for every new account | Set by an admin |
| Payment | No | No | No |
| Transcript, timestamps, copy | Yes | Yes | Yes |
| AI summary | Yes | Yes | Yes |
| Clean transcript | No | Yes | Yes |
| Key insights | No | Yes | Yes |
| Structured notes | No | No | Yes |
| Translation to Burmese or English | Yes | Yes | Yes |
| AI requests per 24 hours | 10 | 40 | 40 |
| AI limit pool | Per browser guest session | Per account | Per account, shared across AI features |
| Video history | 7 days of inactivity | Permanent | Permanent |
| Plan period | Not applicable | No end date | 30 days from the admin's assignment, then Free. Renewed only by an admin. |
| Concurrent requests | 1 | 1 | 1 |

**Counting rules (in code):**
- The window is 24 hours, starting at the first counted AI request.
- Cached results do not count. Saved results are returned without a new AI call.
- Failed requests do not count.
- A clean transcript counts as one request, even if it needs several AI calls internally.
- Translation is not an AI feature and does not count.

**Messages users see (in code):**
- Over the limit: "You have reached your AI limit for this 24-hour period. Please try again later."
- Guest asks for a signed-in feature: "Sign in to use this AI feature."
- Free asks for a Pro feature: "This AI feature is available on Pro."

**Pro period (in code):** An admin sets the plan to Pro. The Pro period ends 30 days later, and the account is treated as Free from then on. An admin must set Pro again to renew.

**Admin actions (in code):** An admin can set a user's plan to Free or Pro with an optional note, and can view the plan change history for a user.

## 7. Current Rules

- **Platform:** YouTube only.
- **Transcript language:** Any caption language is accepted. The original-language transcript is stored as the video provides it.
- **Captions:** Manual captions are preferred over automatic ones in the original language. Machine-translated tracks are never stored as the original. Only JSON3 is supported.
- **No captions:** The user gets a clear error. A fallback is planned.
- **No audio transcription:** Whisper is not supported in the MVP.
- **Concurrency:** One active processing request per user or guest.
- **Translation:** The stored original can be translated to Burmese or English. Each translation is its own transcript row that points to the original.
- **Retention:** Registered users keep history permanently. Guests keep history for 7 days of inactivity.
- **Guest identity:** A guest is a browser session with a random token stored in a cookie. A new browser or a cleared cookie is a new guest.

## 8. AI Features

- **AI outputs:** Summary, key insights, clean transcript, structured notes.
- **Provider:** OpenAI for now (decided). DeepSeek may be added later. The provider stays behind one service interface.
- **Model:** Set by `AI_MODEL` in the Node.js service's environment. The code default is `gpt-6-luna`.
- **Cost:** OpenAI calls cost money and are counted. Live calls need approval before testing.

## 9. Known Gaps and Differences from the Approved Plan Document

The code currently runs these values. `docs/subscription-plans.md` is kept unchanged for now. The team will decide after getting users whether the plan values change in code or in that document.

| Topic | Approved plan document says | Code does |
|---|---|---|
| Free AI limit | 10 per 24 hours | 40 per 24 hours |
| Pro AI limit | 50 per 24 hours | 40 per 24 hours |
| Free features | Summary only | Summary, clean transcript, key insights |
| Translation | Pro only | All users |
| Global daily AI cap | Not in the plan document | `.env.example` mentions `AI_DAILY_LIMIT=20`, but no code reads it. Not implemented. |
| Guest 7-day cleanup | Required | Session expiry is stored; cleanup job is not built |
| Limit message | Mentions Pro | Generic message (section 6) |

Other gaps:
1. Burmese translation quality has not been reviewed.
2. No deployment, monitoring, or production environment is configured yet.
3. Test coverage status is not recorded.
4. Support chat retention period is not decided.
5. Collections and search are designed or planned, not built.

Decided on 2026-12-11 for support chat: guests and signed-in users can chat; chat messages do not count toward the AI limit; chats are kept indefinitely and deleted only with their owner; users cannot see past chats.

## 10. Open Decisions

1. After getting users, decide whether plan values change in code or in `docs/subscription-plans.md`. Until then, `subscription-plans.md` stays as it is. **Open**
2. After getting users, confirm the Free and Pro limits (currently 40 each, so Pro's only difference is the features). **Open**
3. Decide whether the `AI_DAILY_LIMIT` global cap is wanted. If yes, build it; if not, remove it from `.env.example`. **Open**
4. Decide whether to keep the Claude generator in the code. **Open**
5. Decide the support chat retention period. **Open**
7. Decide who can be an admin and how the first admin is created. **Open**
8. Decide what the pricing page says before launch. **Open**
9. Decide when self-service payment is added, and which provider to use. **Open**
10. Chrome extension: decide whether it is in the MVP (Decision 2 in its plan), the v1 scope (Decision 1), and how it reaches the backend without the API key (Decision 4; recommended: through the website server). **Open**

## 11. Source Files

- `nodejs-service/docs/product.md` (this file)
- `nodejs-service/docs/subscription-plans.md` (approved plan document; differs from code, see section 9)
- `nodejs-service/src/users/functions/plan-rules.ts` (limits and features)
- `nodejs-service/src/ai/ai.service.ts` (limit checks, feature gates, counting)
- `nodejs-service/src/admin/` (plan admin endpoints)
- `fe/src/` (frontend pages and components)
- `nodejs-service/docs/developer-guide.md` (setup, migrations, deployment)
- `transcriptai-extension/docs/development-plan.md` (Chrome extension plan)
