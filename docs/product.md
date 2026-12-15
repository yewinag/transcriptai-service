# TranscriptAI: Product Current Stage

Written for: the team. A snapshot of what the product does today, what is in the MVP, and what is still open.

**Version:** v1 (stable baseline)
**Snapshot date:** 2026-12-11
**Last updated:** 2026-12-15: pricing announced on the pricing page: Pro 1-Month 136 THB or 4 USDT, Pro 1-Year 1,000 THB or 36 USDT; Pro can be set by an admin after a payment is checked (section 6.5); refunds: none once Pro is activated; customer-service knowledge base updated. Earlier: 2026-12-14 (chat with AI about a transcript frozen; per-feature AI limits decided; Pro Monthly and Pro Yearly plans in the admin; analytics and privacy rules added in section 7.1, extension analytics built (off until VITE_GA_MEASUREMENT_ID is set); see sections 4, 6, 7, 8, 9 and 10)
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

**Not in MVP (later):** personal collections (Pro), search, online payment provider or automatic checkout (Pro is paid by crypto transfer, approved by hand; section 6.3), concurrent requests (Premium), audio transcription (Whisper), non-YouTube platforms, a fallback for videos without captions, chat with AI about a video's transcript (frozen 2026-12-14; see section 10).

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
| Chat with AI about a transcript | Frozen (2026-12-14). Code exists in the Node.js service, the website and the extension; it is not in the MVP and not launched. | Not tested against live OpenAI. Do not promise it to users. See section 10. |
| Deployment | Not launched | Hosting: Fly.io (decided 2026-12-11). See the developer guide. |
| Billing | Announced 2026-12-15. Pro is paid by crypto transfer (USDT TRC20, section 6.3), or by Thai bank transfer after an email request (section 6.4). Both are approved by an admin, who sets the plan in the admin tool (section 6.5). The payment page is built. Refunds: none once Pro is activated. | No online payment provider. |

## 5. Service Responsibilities (Decided)

| Service | Owns |
|---|---|
| **Node.js (NestJS, `nodejs-service/`)** | Transcript extraction, translation, AI summary, clean transcript, key insights, structured notes, plan and limit checks, users, auth, history, admin. |
| **Agent service (FastAPI, `agentive-py-service/`)** | The customer-service agent for the support chat. Will become a separate service. |

## 6. Plans and Limits (Decided 2026-12-14; code not yet updated)

This section is the decided plan. The code still runs the older values (one shared pool of 40 per 24 hours). Section 9 lists the differences, and the code will be changed later.

There are three plan types: **Free** (for guests and registered users), **Pro Monthly** and **Pro Yearly** (for registered users only). A guest is a user type, not a plan: a guest is on the Free plan with the guest limits below.

### 6.1 Plan types

| | Free | Pro Monthly | Pro Yearly |
|---|---|---|---|
| Who it is for | Guests and registered users. Default for every new account. | Registered users | Registered users |
| How the plan is set | Default | Set by an admin | Set by an admin |
| Payment | No | Crypto transfer, approved by an admin (section 6.3) | Crypto transfer, approved by an admin (section 6.3) |
| AI summary | Yes (guest and registered) | Yes | Yes |
| Clean transcript | No (guest), Yes (registered) | Yes | Yes |
| Key insights | No (guest), Yes (registered) | Yes | Yes |
| Structured notes | No | Yes | Yes |
| AI requests per 24 hours, per AI feature | 10 (guest, summary only, not changed by the 2026-12-14 decision), 30 (registered) | 100 | 100 |
| AI limit count | Per AI feature, per browser guest session (guest), per AI feature, per account (registered) | Per AI feature, per account | Per AI feature, per account |
| Video history | 7 days of inactivity (guest), permanent (registered) | Permanent | Permanent |
| Plan period | No end date | 31 days from the admin's assignment, then Free. Renewed only by an admin. | 365 days from the admin's assignment, then Free. Renewed only by an admin. |

Pro Monthly and Pro Yearly have the same features and limits. They are separate plan values in the code (`pro_monthly`, `pro_yearly`, migration 0019). An admin chooses the plan, and the period follows from it.

Customer-facing names (decided 2026-12-15): **Pro 1-Month** is Pro Monthly, and **Pro 1-Year** is Pro Yearly. The customer-service agent and the subscription plan document use these names.

### 6.3 Pro payment flow, crypto (decided 2026-12-14; payment page built, approval by hand)

Pro is paid by a crypto transfer, and an admin approves it by hand. No payment provider or webhook is used. The steps are:

1. The user, signed in, chooses Pro Monthly or Pro Yearly on the pricing page and opens the payment page.
2. The payment page shows the wallet address and a QR code for **USDT on the TRON network (TRC20)**, and the amount for the chosen plan. (The request said "usdt20 (torn)"; we read this as USDT TRC20 on TRON. Confirm.)
3. The user sends the USDT from their own wallet.
4. The payment page gives the support email. The user emails it with a **screenshot of the transfer** and their **user name**.
5. An admin checks the transfer on the blockchain explorer, using the transaction ID shown in the screenshot: the amount, the receiving address, the network, and that the transaction has not been used before. The screenshot must show the transaction ID; a screenshot without it is not enough. (The explorer check is our addition; please confirm.)
6. If it matches, the admin sets the user's plan to Pro in the admin tool. The approval is recorded in the plan change history with the transaction ID as the note. Target: within 5 minutes.

Rules:
- Each transaction ID can be used for one approval only.
- The user name is used to find the account. Names may not be unique, so how to match a name to one account is open (section 10).
- A payment that is wrong in amount or network is not approved until the user sends the difference or the correct payment. How to handle this is open (section 10).
- The wallet address is set in configuration, not in code, so it can be changed.

Prices (decided 2026-12-14): Pro Monthly 4 USDT a month; Pro Yearly 3 USDT a month, billed 36 USDT a year.

### 6.4 Pro by bank transfer, requested by email (decided 2026-12-14; on the payment page, approval by hand)

For users who have no crypto wallet, or prefer not to use crypto. Nothing is paid on the website.

1. The payment page (section 6.3) has a second option: "Request Pro by email". It opens an email to the support address with the plan filled in. No name is needed.
2. The admin replies by email with a Thai bank payment QR code and the amount. The bank details are sent by email, not shown on the website.
3. The user pays the amount by bank transfer.
4. When the admin confirms the payment, the admin sets the user's plan to Pro in the admin tool, with the bank transfer noted in the plan change history.
5. Target: within 2 minutes of confirmation. (The crypto flow in section 6.3 targets 5 minutes.)

Amounts (decided 2026-12-14, confirmed 2026-12-15): Pro Monthly 136 THB; Pro Yearly 1,000 THB. `subscription-plans.md` now says the same.

Pro period: 31 days for Pro Monthly and 365 days for Pro Yearly (section 6.1; confirmed 2026-12-15). `subscription-plans.md` now says the same.

Refunds (decided 2026-12-15): no refunds once a Pro plan has been activated. Not decided yet: who covers approvals outside working hours.

### 6.5 Setting a Pro plan in the admin (ready 2026-12-15)

1. Confirm the payment first. For USDT, check the transaction ID on the screenshot on the blockchain explorer (section 6.3, step 5). For bank transfer, confirm the transfer by email (section 6.4).
2. Find the user in the admin Users page (search by email or user ID). The payment match by user name is open (section 10).
3. Set the plan to Pro Monthly (31 days) or Pro Yearly (365 days). Note the transaction ID, or "bank transfer".
4. Check the user's plan change history.

Do not set Pro without a confirmed payment. To renew, the user pays again, and an admin sets the plan again. The period starts when the plan is set.

### 6.2 User types

| | Guest | Registered |
|---|---|---|
| Account | No | Yes (register and log in) |
| Plan | Free only | Free, Pro Monthly or Pro Yearly |
| Transcript, timestamps, copy | Yes | Yes |
| Translation to Burmese or English | Yes | Yes |
| Concurrent requests | 1 | 1 |

**Counting rules (decided 2026-12-14):**
- Each AI feature (summary, key insights, clean transcript, structured notes) has its own count and its own 24-hour window. The window starts at the user's first request for that feature.
- Cached results are not counted. Saved results are returned without a new AI call.
- Failed requests do not count.
- A clean transcript counts as one request, even if it needs several AI calls internally.
- Translation is not an AI feature and does not count.

**Messages users see:**
- Over the limit (decided 2026-12-14): "You have reached your AI limit of {limit} for this 24-hour period. Please try again later." `{limit}` is the user's own limit for that AI feature: 10 for a guest, 30 for Free, 100 for Pro. The same message is shown to all users, with a different number.
- The code currently says "You are in the daily limit of 40 AI requests." (section 9). It will be changed later.
- Guest asks for a signed-in feature: "Sign in to use this AI feature."
- Free asks for a Pro feature: "This AI feature is available on Pro."

**Pro period (in code):** An admin sets the plan to Pro Monthly (31 days) or Pro Yearly (365 days). The period ends then, and the account is treated as Free from then on. An admin must set the plan again to renew.

**Admin actions (in code):** An admin can set a user's plan to Free, Pro Monthly or Pro Yearly with an optional note, and can view the plan change history for a user. A change from one Pro plan to the other is recorded in the history.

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

### 7.1 Analytics and privacy (decided 2026-12-14)

- **Website:** Google Analytics 4 and Google Tag Manager are installed on the website by the team.
- **Chrome extension (decided 2026-12-14; built, off until configured):** Chrome's Manifest V3 does not allow an extension to load Google's tag script or a tag manager container. So the extension's background worker sends the panel's events to GA4's browser collection endpoint (`google-analytics.com/g/collect`), using the public measurement ID. No API secret is used or shipped. The build reads `VITE_GA_MEASUREMENT_ID`; when it is empty, nothing is sent.
  - Permissions added: `storage` (one random client ID per install) and host access to `https://www.google-analytics.com/*`.
  - Events (codes only): `panel_shown`, `transcript_loaded` (language), `language_changed` (language), `copy_used` (mode), `ai_view_opened` (feature), `ai_created` (feature, language), `ai_failed` (feature, HTTP status), `account_opened`, `view_plans_clicked`, `sign_in_clicked` (mode: login or register). The background worker refuses any other event or parameter.
  - **Open:** whether users are asked before any event is sent (section 10, item 15). The extension does not ask yet.
- **Never sent:** video URLs or IDs, transcript text, AI output, email, name, or the account ID. Only a random analytics ID, generated once per browser or extension install, may identify a visitor.
- **Store disclosure:** before the extension sends any analytics, its Chrome Web Store listing and the privacy policy must describe what is collected and why.

## 8. AI Features

- **AI outputs:** Summary, key insights, clean transcript, structured notes.
- **Chat with AI about a transcript:** Frozen (2026-12-14). Not an MVP feature. Its product flow (temporary answers, saved only after a thumbs up or down) is not decided; see section 10.
- **Provider:** OpenAI for now (decided). DeepSeek may be added later. The provider stays behind one service interface.
- **Model:** Set by `AI_MODEL` in the Node.js service's environment. The code default is `gpt-6-luna`.
- **Cost:** OpenAI calls cost money and are counted. Live calls need approval before testing.

## 9. Known Gaps and Differences from the Approved Plan Document

The code currently runs these values. The decided limits in section 6 (2026-12-14) are not yet in the code; the code will be changed later.

| Topic | Decided or approved plan says | Code does |
|---|---|---|
| Free AI limit | 30 per 24 hours for each AI feature (decided 2026-12-14) | 30 per 24 hours for each AI feature, own window per feature (changed 2026-12-15) |
| Pro AI limit | 100 per 24 hours for each AI feature, monthly and yearly (decided 2026-12-14) | 100 per 24 hours for each AI feature, own window per feature (changed 2026-12-15) |
| Free features | All four AI features, 30 each (`subscription-plans.md`) | Summary, clean transcript, key insights. No structured notes. |
| Translation | Not an AI feature; all users (`subscription-plans.md`) | All users |
| Global daily AI cap | Not in the plan document | `.env.example` mentions `AI_DAILY_LIMIT=20`, but no code reads it. Not implemented. |
| Guest 7-day cleanup | Required | Session expiry is stored; cleanup job is not built |
| Limit message | "You have reached your AI limit of {limit} for this 24-hour period. Please try again later.", with the user's own limit (decided 2026-12-14) | Same message, with the user's own limit (changed 2026-12-15) |

Other gaps:
1. Burmese translation quality has not been reviewed.
2. No deployment, monitoring, or production environment is configured yet.
3. Test coverage status is not recorded.
4. Support chat retention period is not decided.
5. Collections and search are designed or planned, not built.

Decided on 2026-12-11 for support chat: guests and signed-in users can chat; chat messages do not count toward the AI limit; chats are kept indefinitely and deleted only with their owner; users cannot see past chats.

## 10. Open Decisions

1. After getting users, decide whether plan values change in code or in `docs/subscription-plans.md`. Until then, `subscription-plans.md` stays as it is. **Open**
2. Free and Pro limits: **Decided 2026-12-14.** Free gets 30 per 24 hours for each AI feature; Pro gets 100 per 24 hours for each AI feature (monthly and yearly). Cached results are not counted. The code change is still to do.
12. Limit message: **Decided 2026-12-14.** Same wording for all users, with the user's own limit in place of `{limit}` (section 6). The code change is still to do. Open only if the wording itself needs a change.
13. Guests: whether the guest limit (10 per 24 hours, summary only) changes to a per-feature count. **Open**
14. Free: whether structured notes are included. The approved plan document says yes; section 6 says no. **Open**
3. Decide whether the `AI_DAILY_LIMIT` global cap is wanted. If yes, build it; if not, remove it from `.env.example`. **Open**
4. Decide whether to keep the Claude generator in the code. **Open**
5. Decide the support chat retention period. **Open**
7. Decide who can be an admin and how the first admin is created. **Open**
8. Pricing wording: **Decided and announced 2026-12-15.** Prices: Pro 1-Month 136 THB or 4 USDT; Pro 1-Year 1,000 THB or 36 USDT (3 USDT a month, billed 36 USDT a year). Still to align: the pricing page says "Monthly" and "Yearly", while the agent and plan doc say "Pro 1-Month" and "Pro 1-Year". **Open (naming only)**
9. Payment: crypto transfer (section 6.3) and bank transfer requested by email (section 6.4) are decided and the payment page is built. Refunds are decided (none once activated, 2026-12-15). Open points: approval cover outside working hours, and handling of wrong amounts. The Burmese text on the payment page needs a native speaker's review before launch. **Open**
10. Chrome extension: decide whether it is in the MVP (Decision 2 in its plan), the v1 scope (Decision 1), and how it reaches the backend without the API key (Decision 4; recommended: through the website server). **Open**
11. Chat with AI about a transcript: **Frozen** by the product owner on 2026-12-14. When it is unfrozen, decide: the product flow (proposed: one-time chat, with an answer kept only after a thumbs up or down); where unrated answers are held and for how long (proposed: a temporary server-side store, 15-minute expiry); whether unrated answers count toward the daily limit; whether guests and the extension get the feature; and whether the current conversation tables are replaced. **Open**
15. Extension analytics (section 7.1): the transport (GA4 browser collection endpoint, no secret) and the event list are **decided and built**, 2026-12-14. Still open: (a) whether the extension asks users to opt in before any event is sent; until that is decided, set `VITE_GA_MEASUREMENT_ID` only for builds where it is settled; (b) confirm that the GA4 property matches the website's measurement ID. **Open**

## 11. Source Files

- `nodejs-service/docs/product.md` (this file)
- `nodejs-service/docs/subscription-plans.md` (approved plan document; differs from code, see section 9)
- `nodejs-service/src/users/functions/plan-rules.ts` (limits and features)
- `nodejs-service/src/ai/ai.service.ts` (limit checks, feature gates, counting)
- `nodejs-service/src/admin/` (plan admin endpoints)
- `fe/src/` (frontend pages and components)
- `nodejs-service/docs/developer-guide.md` (setup, migrations, deployment)
- `transcriptai-extension/docs/development-plan.md` (Chrome extension plan)
