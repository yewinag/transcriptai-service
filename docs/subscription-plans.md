# TranscriptAI Plans: Guest, Free, and Pro

Written for: the product owner and developers, to define what each plan includes, its limits, and how plans are managed.

Status: **Approved by product owner (2026-12-12). Updated 2026-12-15:** Pro 1-Month is 136 THB and lasts 31 days (confirmed by the product owner). Items marked **Open** still need a decision. Limits and rules below apply in staging as well as production.

---

## 1. Plan Summary

| | Guest | Free (registered) | Pro 1-Month (136 THB) | Pro 1-Year (1000 THB) |
|---|---|---|---|---|
| Sign-up required | No | Yes (register and log in) | Yes (register and log in) | Yes (register and log in) |
| How the plan is set | Not applicable | **Default for every new account** | Self-service or admin-managed | Self-service or admin-managed |
| Pricing | Free | Free | 136 THB/month (bank transfer) or 4 USDT/month (crypto) | 1000 THB/year (bank transfer) or 36 USDT/year (crypto) |
| Transcript extraction | Yes | Yes | Yes | Yes |
| Timestamp navigation and copy | Yes | Yes | Yes | Yes |
| English to Burmese translation (not AI, not counted) | Yes | Yes | Yes | Yes |
| **AI Summary** | ❌ | 30 per 24h | 100 per 24h | 100 per 24h |
| **Key insights (AI)** | ❌ | 30 per 24h | 100 per 24h | 100 per 24h |
| **Clean transcript (AI)** | ❌ | 30 per 24h | 100 per 24h | 100 per 24h |
| **Structured notes (AI)** | ❌ | ❌ | 100 per 24h | 100 per 24h |
| **Chat with AI about video's transcript (AI)** | ❌ | 10 videos per 24h | 100 videos per 24h | 100 videos per 24h |
| Personal collections | No | No | Yes | Yes |
| Video history | 7 days of inactivity | Permanent | Permanent | Permanent |
| Concurrent requests | 1 | 1 | 1 (multiple is a future Premium feature) | 1 (multiple is a future Premium feature) |
| Plan period | Not applicable | No end date | **31 days from purchase or admin assignment** | **365 days from purchase or admin assignment** |

**Summary of the rules:**
- **Guest:** Transcript and translation only. No AI features.
- **Free:** AI summary, key insights, and clean transcript, with 30 per 24h limit for each feature. No structured notes. 10 videos per 24h for chat.
- **Pro 1-Month & Pro 1-Year:** All AI features with 100 per 24h limit for each feature and 100 videos per 24h for chat. Pro plans have personal collections.
- Translation is not an AI feature and does not count toward any limit.
- Cached and failed requests do not count.

## 2. Definitions

- **Guest:** A user who has not registered. Identified by a guest session. History is kept for 7 days of inactivity, per `db/db-design.md`. Guest can use transcript and translation only.
- **Free:** A registered user. Every new account starts on Free. Free users have the AI summary, key insights, and clean transcript, with 30 per 24h limits for each (or 10 videos per 24h for chat). Structured notes are Pro only.
- **Pro 1-Month:** A registered user with a 31-day subscription (136 THB). Pro users have all AI features with 100 per 24h limits (or 100 videos for chat) and personal collections.
- **Pro 1-Year:** A registered user with a 365-day subscription (1000 THB). Same features and limits as Pro 1-Month but longer duration and better value.
- **AI feature:** Any feature that calls an AI provider: AI summary, key insights, clean transcript, structured notes, and chat with AI about video's transcript. English to Burmese transcript translation is not AI and does not count toward the AI limit.
- **Admin:** A staff account with access to the admin website. Admins can manage Free-to-Pro upgrades and view plan history.

## 3. Account Rules

1. **Every new account is Free.** Registration creates the account with the Free plan. No payment is needed.
2. **Pro requires an account.** A guest cannot be granted Pro. The guest must register and log in first, and then can purchase Pro.
3. **Self-service Pro upgrade.** Users can purchase Pro 1-Month or Pro 1-Year directly through the website **(payment provider and flow TBD in section 6)**.
4. **Admin can also manage Pro plans.** Admins can assign or renew Pro plans for users, for example for trials or special cases.
5. **Plan is checked on the server.** The backend decides the plan from the stored record before each request. The frontend only displays the plan.
6. **Every plan change is recorded.** Each change stores who made it (user via self-service, or admin), the old plan, the new plan, the time, and optionally a note (admin-only).
7. **Pro expires at plan period end.** When a Pro 1-Month or Pro 1-Year period ends, the account automatically returns to Free. Users can renew by purchasing again.
8. **Cached requests do not count.** Transcripts are cached by video ID. A request served from the cache does not count against the AI limit, so a user who gets a stored result does not use up their limit. Failed requests do not count either.
9. **The AI limit is a 24-hour window per feature.** Each AI feature (summary, key insights, clean transcript, structured notes, chat) has its own 24-hour window. The window starts at the user's first request for that feature. Requests made within the window count toward that window's limit. When 24 hours have passed since the window started, the count resets for that feature.
10. **A guest is a browser that is not signed in.** The website keeps a random guest token in a cookie, and each guest session is counted on its own. A new browser, or a cleared cookie, is a new guest. A guest session lasts 7 days without a visit, the same as guest history.

## 4. Admin Plan Management

### 4.1 What an admin can do
- Search for a user by email or user ID.
- View the user's current plan and the date Pro ends. A Pro period that has ended shows as Free. Ended Pro accounts can be renewed by the user via self-service or by an admin.
- Assign Pro 1-Month or Pro 1-Year to a user, which starts the respective period.
- Renew Pro by assigning the plan again after it has ended, which starts a new period.
- Set a user back to Free before the period ends.
- Add a short note to each change, for example "Trial for partner school".
- View the plan change history for a user.

### 4.2 What an admin cannot do
- Edit a user's history, collections, or transcripts.
- Change limits for a single user. Limits are the same for all users on the same plan.
- Override or refund self-service purchases **(payment flow TBD)**.

### 4.3 Admin access
- Admin accounts are created by an existing admin **(Open: O7, who creates the first admin)**.
- Admin actions require the admin to be logged in with an admin role. The backend checks this on every admin request.

## 5. Limit Behavior

### 5.1 AI Limits by Plan

- **Guest:** No AI features. Transcript and translation only.
- **Free:** 30 per 24h for each of: summary, key insights, clean transcript. No structured notes. 10 videos per 24h for chat.
- **Pro:** 100 per 24h for each of: summary, key insights, clean transcript, structured notes. 100 videos per 24h for chat.

### 5.2 How Limits Are Counted

- Limits count **AI requests**, not page views or non-AI features.
- Each AI feature has its own 24-hour window and counter, starting fresh at the user's first request for that feature.
- **Cached requests do not count.** If a transcript or AI result is already stored, the user gets it without counting against their limit.
- **Failed requests do not count.** A request fails if the AI provider errors, the service is busy, or the AI's answer is unusable. Requests refused before any AI call (for example, no English captions) never count.
- **Clean transcript, structured notes, and summary each count as one request**, however many parts the video is split into internally.
- **Chat counts per video:** Each video the user chats about counts as one request, regardless of how many messages are exchanged in that chat.
- **Translation does not count.** It is not an AI feature.

### 5.3 When Limits Are Reached

When a user reaches the limit for a feature:
- The request is refused with a message: "You have reached your AI limit for this 24-hour period. Please try again later."
- The user can wait for the 24-hour window to reset (24 hours after their first request for that feature), or upgrade to Pro for higher limits.

### 5.4 When Plan Expires

- When a Pro period ends, the next request is checked against Free limits.
- If the user is in the middle of a 24-hour window for a feature when their Pro expires, the counter continues but the new limit (Free) applies. Already-used requests in that window count toward the Free limit.

## 6. Self-Service Payment and Payment Flow

### 6.1 Pricing (Approved 2026-12-12)

- **Pro 1-Month:** 136 THB (31 days)
- **Pro 1-Year:** 1000 THB (365 days; about 83 THB/month)
- Currency: Thai Baht (THB) for bank transfer. The crypto price is USDT: Pro Monthly 4 USDT; Pro Yearly 36 USDT (3 USDT a month, billed 36 USDT a year).
- **Payment methods in use (decided 2026-12-14; see `docs/product.md` sections 6.3 and 6.4):** USDT on TRON (TRC20), and Thai bank transfer requested by email. Both are approved by an admin by hand.
- **Online payment provider:** TBD. The provider is not used yet.

### 6.2 Payment Flow (Planned)

1. The user selects **Upgrade to Pro** and chooses 1-Month or 1-Year.
2. The user completes payment with a provider **(TBD: provider, e.g., Stripe, 2C2P)**.
3. The payment provider confirms through a webhook or callback. The backend sets the plan and stores the payment details. The browser never sets the plan itself.
4. The user's plan is activated immediately upon successful payment.

### 6.3 Admin vs. Self-Service Plans (Conflict Resolution)

Admin-set plans and self-service paid plans must be stored so that neither overwrites the other. If a user's Pro period was set by an admin and expires before their self-service purchase, the self-service plan takes over. If a user has an active self-service subscription, an admin can still view and log plan changes but cannot override the subscription until it expires.

### 6.4 Later Phases (Not Implemented Yet)

- Refunds: decided 2026-12-15. No refunds once a Pro plan has been activated. Cancellation rules are not decided.
- Invoice generation and history
- Recurring billing renewal (or manual renewal on expiry)
- Payment method management (edit, delete, set default)

## 7. Plan-Related Messages for the Support Agent

- "Every TranscriptAI account starts on the Free plan. Create an account to keep your history permanent and unlock AI features."
- "Free includes the AI summary, key insights, and clean transcript, each with 30 per 24 hours, plus chat with up to 10 videos per 24 hours. Structured notes are part of Pro."
- "Pro 1-Month (136 THB) or Pro 1-Year (1000 THB) gives you 100 per 24 hours for each feature and 100 videos for chat, plus personal collections."
- "Guests can extract transcripts and translate them, but AI features are for registered users."
- Do not tell a user how to get Pro for free or how to bypass limits.
- For support issues with payment, refunds, or billing **(TBD: payment provider contact flow)**.

## 8. Open Questions and Decisions

### Resolved (2026-12-12)

1. **Plan tiers:** Guest, Free, Pro 1-Month (136 THB, 31 days), Pro 1-Year (1000 THB, 365 days). ✅ (Updated 2026-12-15.)
2. **AI limits:** Free 30 per 24h per feature; Pro 100 per 24h per feature. ✅
3. **Chat feature:** New AI feature; 10 videos per 24h for Free, 100 for Pro. ✅
4. **Pricing:** 136 THB/month, 1000 THB/year (bank transfer); 4 USDT/month, 36 USDT/year (crypto). ✅ (Updated 2026-12-15.)
5. **24-hour window:** Per-feature window starting at first request for that feature. ✅
6. **Cached and failed requests:** Do not count. ✅

### Still Open

1. **O7:** Confirm who can be an admin, and how the first admin is created.
2. **O8:** Confirm what happens to collections when Pro ends (deleted, archived, or kept but hidden).
3. **O9:** Confirm the pricing page wording before launch. (Update from "not announced yet")
4. **O10:** Confirm the payment provider (Stripe, 2C2P, other, or TBD).
5. **O11:** Confirm the payment flow implementation timeline and whether refunds/cancellations are supported.
6. **O12:** Confirm whether Pro plans auto-renew or require manual renewal.

## 9. Related Documents

- `PRODUCT.md`: product scope (to be updated to match this document).
- `docs/product.md`: current stage record.
- `db/db-design.md`: guest retention and the data model. The plan field, Pro period end date, and admin change log are needed. Its staging row (§ AI usage limits) is to be updated to match this document.
- `CLAUDE.md` section 4: updated to say the same plan rules and limits apply in staging.
