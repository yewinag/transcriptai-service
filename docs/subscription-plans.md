# TranscriptAI Plans: Guest, Free, and Pro

Written for: the product owner and developers, to define what each plan includes, its limits, and how plans are managed.

Status: **Approved by product owner (2026-12-08).** Items marked **Open** still need a decision. Limits and rules below apply in staging as well as production.

---

## 1. Plan Summary

| | Guest | Free (registered) | Pro (registered) |
|---|---|---|---|
| Sign-up required | No | Yes (register and log in) | Yes (register and log in) |
| How the plan is set | Not applicable | **Default for every new account** | Set by an admin in the admin website |
| Payment | No | No | No (admin-managed; payment is a later phase, see section 6) |
| Transcript extraction (English) | Yes | Yes | Yes |
| Timestamp navigation and copy | Yes | Yes | Yes |
| AI summary | Yes | Yes | Yes |
| Key insights (AI) | No | No | Yes |
| Structured notes (AI) | No | No | Yes |
| English to Burmese translation (not AI, not counted) | No | No | Yes |
| Personal collections | No | No | Yes |
| AI limit | **10 AI summaries per 24 hours** | **10 AI summaries per 24 hours** | **50 AI requests per 24 hours, shared across all AI features** |
| Video history | 7 days of inactivity | Permanent | Permanent |
| Concurrent requests | 1 | 1 | 1 (multiple is a future Premium feature) |
| Plan period | Not applicable | No end date | **30 days from the admin's Pro assignment, then returns to Free. Renewed only by an admin.** |

**Summary of the rules:**
- Guest and Free can use **only the AI summary**, at 10 per 24 hours.
- Pro can use **every AI feature**, at 50 per 24 hours, shared across those features. Burmese transcript translation is Pro only and does not count toward the AI limit.
- Non-AI features (transcript, timestamps, copy) are not limited by the AI limit.

## 2. Definitions

- **Guest:** A user who has not registered. Identified by a guest session. History is kept for 7 days of inactivity, per `db/db-design.md`.
- **Free:** A registered user. Every new account starts on Free.
- **Pro:** A registered user whose plan an admin has set to Pro. Pro lasts 30 days from the assignment, then the account returns to Free. Guests cannot be Pro.
- **AI feature:** Any feature that calls an AI provider: AI summary, key insights, and structured notes. The AI summary in Burmese is still an AI summary. English to Burmese transcript translation is not AI and does not count toward the AI limit.
- **Admin:** A staff account with access to the admin website. Only admins can change a user's plan.

## 3. Account Rules

1. **Every new account is Free.** Registration creates the account with the Free plan. No payment is needed.
2. **Pro requires an account.** A guest cannot be granted Pro. The guest must register and log in first, and then an admin can set the plan.
3. **Only admins change plans.** Users cannot upgrade or renew themselves.
4. **Plan is checked on the server.** The backend decides the plan from the stored record before each request. The frontend only displays the plan.
5. **Every plan change is recorded.** Each change stores the admin who made it, the old plan, the new plan, the time, and an optional note.
6. **Pro is 30 days, renewed by an admin.** When an admin sets an account to Pro, the Pro period is 30 days from that moment. When it ends, the account returns to Free automatically. To continue Pro, an admin sets the plan again, which starts a new 30 days. Nothing renews automatically.
7. **Cached requests do not count.** Transcripts are cached by video ID. A request served from the cache does not count against the AI limit, so a user who gets a stored result does not use up their limit. Failed requests do not count either.
8. **The AI limit is a 24-hour window.** The window starts at the user's first AI request. Requests made within the window count toward that window's limit. When 24 hours have passed since the window started, the count resets, and the next AI request starts a new window.
9. **A guest is a browser that is not signed in.** The website keeps a random guest token in a cookie, and each guest session is counted on its own. A new browser, or a cleared cookie, is a new guest. A guest session lasts 7 days without a visit, the same as guest history.

## 4. Admin Plan Management (Phase 1)

### 4.1 What an admin can do
- Search for a user by email or user ID.
- View the user's current plan and the date Pro ends. A Pro period that has ended shows as Free. Ended Pro accounts must be renewed by an admin.
- Set a user to Pro, which starts a 30-day Pro period.
- Renew Pro by setting the plan to Pro again after it has ended, which starts a new 30-day period.
- Set a user back to Free before the 30 days end.
- Add a short note to each change, for example "Trial for partner school".
- View the change history for a user.

### 4.2 What an admin cannot do
- Edit a user's history, collections, or transcripts.
- Change limits for a single user. Limits are the same for all Guest, all Free, and all Pro users.

### 4.3 Admin access
- Admin accounts are created by an existing admin **(Open: O7, who creates the first admin)**.
- Admin actions require the admin to be logged in with an admin role. The backend checks this on every admin request.

## 5. Limit Behavior

- **Guest and Free:** 10 AI summaries per 24-hour window.
- **Pro:** 50 AI requests per 24-hour window, one shared pool across all AI features. Burmese translation does not count toward it.
- **Burmese summary:** counts as an AI summary for Free and guests, the same as an English summary.
- When a user reaches the limit, the request is refused with one message for guests and Free users: the AI limit for this 24-hour period is used up, the limit resets 24 hours after the first request in the period, and Pro includes more AI requests and is assigned by the TranscriptAI team. The message does not suggest registering, because a new account has the same limit as a guest. Pro-only features are refused with a separate message: the feature is part of Pro, and the AI summary is available on Free and as a guest.
- Limits count **AI requests**, not page views or non-AI features.
- Cached requests **do not count** (confirmed).
- Failed requests **do not count** (confirmed). A request fails if the AI provider errors, the service is busy, or the AI's answer is unusable. Requests refused before any AI call (for example, no English captions) never count.
- A **clean transcript counts as one request**, however many parts the video is split into internally.
- When a Pro period ends, the next request is checked against Free limits.

## 6. Later Phase: Self-Service Payment (Not in Phase 1)

When payment is added, the following applies. This section is for planning only.

1. The user selects **Upgrade to Pro** and completes payment with a provider **(TBD: provider)**.
2. The provider confirms through a webhook. The backend sets the plan. The browser never sets the plan itself.
3. Admin-set plans and paid plans must be stored so that an admin change is not overwritten by a payment webhook, or the other way round **(TBD: rule)**.

### 6.1 Pricing and billing (TBD, later phase)
- Price and billing period (monthly, yearly, or both)
- Currency and accepted payment methods
- Payment provider
- Refund and cancellation rules

## 7. Plan-Related Messages for the Support Agent

- "Every TranscriptAI account starts on the Free plan. Create an account to get started and keep your history."
- "Free includes the AI summary, with 10 per 24 hours. Pro includes every AI feature, with 50 per 24 hours, and is assigned by the TranscriptAI team."
- "Pricing for Pro is not announced yet." (Do not state a price.)
- Do not tell a user how to get Pro for free or how to bypass limits.

## 8. Open Questions

1. **Resolved:** Guest limit is 10 AI summaries per 24 hours.
2. **Resolved:** Pro limit is 50 AI requests per 24 hours, one shared pool across all AI features.
3. **Resolved:** Free limit is 10 AI summaries per 24 hours.
4. **Resolved:** The limit is a 24-hour window that starts at the user's first AI request. It is not a calendar-day reset, so no timezone is needed.
5. **Resolved:** Cached requests do not count. Failed requests do not count. A clean transcript counts as one request, not one per part.
6. **Resolved:** Pro renewal is done only by an admin. Nothing renews automatically.
7. **O7:** Confirm who can be an admin, and how the first admin is created.
8. **O8:** Confirm what happens to collections when Pro ends.
9. **O9:** Confirm the pricing page wording before launch.

## 9. Related Documents

- `PRODUCT.md`: product scope (to be updated to match this document).
- `docs/product.md`: current stage record.
- `db/db-design.md`: guest retention and the data model. The plan field, Pro period end date, and admin change log are needed. Its staging row (§ AI usage limits) is to be updated to match this document.
- `CLAUDE.md` section 4: updated to say the same plan rules and limits apply in staging.
