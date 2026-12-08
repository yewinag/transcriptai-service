# TranscriptAI Customer Service Knowledge Base (Source Collection)

Written for: the team collecting and reviewing facts before they are loaded into the customer-service agent.

Status: draft. Plan facts are aligned with `docs/subscription-plans.md` (approved 2026-12-08). The chunked version the agent loads is `docs/customer-service-agent-knowledge.md`, which supersedes this file for answers. Items marked **TODO** need an answer from the team. Do not publish answers to customers until the item is marked **Verified**.

---

## 1. Purpose

This file collects the facts the customer-service agent will use to answer questions about the TranscriptAI website. Each item should be short, self-contained, and traceable to a source.

## 2. Product Overview

- **Name:** TranscriptAI
- **Tagline:** Watch Less. Understand More.
- **What it does:** Helps users understand long-form YouTube videos through transcripts, translations, AI summaries, key insights, and structured notes.
- **Languages:** The website UI supports English and Burmese.
- **Source:** `PRODUCT.md`, `CLAUDE.md`

## 3. Supported Features (MVP)

| Feature | Status | Notes |
|---|---|---|
| YouTube URL submission | Available | Users can paste a YouTube URL or video ID |
| Video metadata extraction | Available | |
| English transcript extraction | Available | Only when the video has English captions |
| Timestamp navigation | Available | Click a timestamp to jump to that part of the video |
| Transcript copying | Available | |
| English-to-Burmese translation | Available, Pro only (secondary) | Quality and wording are still being reviewed |
| AI summary | Available (Guest, Free, Pro) | Guest and Free: 10 per 24 hours. Pro: 50 AI requests per 24 hours, shared across AI features |
| Key insights | Available, Pro only | |
| Clean transcript | Available (plan to confirm) | |
| Structured notes | Available, Pro only | |
| Personal collections | Pro only | |
| Video history | Registered users: permanent. Guests: 7 days of inactivity | |

**Source:** `PRODUCT.md` section 7, `db/db-design.md`

**TODO:** Confirm that the "Available" status is accurate for production, not just for the current code.

## 4. Known Limits (The Agent Must State These Clearly)

- Only **YouTube** videos are supported. Other platforms are not supported.
- Only **English** transcripts are stored. Videos without English captions return an error.
- **Audio transcription (Whisper) is not supported** in the MVP. The agent must not suggest it.
- **One active processing request** per user or guest at a time.
- **AI limits:** Guest and Free: 10 AI summaries per 24 hours. Pro: 50 AI requests per 24 hours, shared across AI features. Requests served from the cache do not count. Whether failed requests count is still open.
- **Plan access:** Key insights, structured notes, Burmese translation, and collections are Pro only. Free and guest accounts can use the AI summary only.
- **Interactive video Q&A, quizzes, and flashcards are not available.** They are future ideas only. The agent must not promise them.
- Some videos have no accessible captions. Transcript availability depends on the source video.

**Source:** `CLAUDE.md` section 4, `PRODUCT.md` section 7, `fe/src/data/homepage.ts`

## 5. How-To Steps

### 5.1 Generate a transcript and summary
1. Paste a supported YouTube video URL into the input field.
2. Select **Get Transcript & Summary**.
3. Wait for processing to finish, then read the transcript and summary.

**Source:** `fe/src/data/homepage.ts` (FAQ)
**TODO:** Confirm the expected processing time and what the user sees while waiting.

### 5.2 Jump to a part of the video
1. Click a timestamp in the transcript.
2. The video opens at that point.

**Source:** `fe/src/data/homepage.ts` (FAQ)

### 5.3 Translate a transcript
**TODO:** Confirm the exact steps and which languages are available. The FAQ says availability "will depend on the supported translation service", which is not specific enough for customers.

### 5.4 Create a personal collection (registered users)
**TODO:** Document the steps. Source: `fe/src/app/library/`.

### 5.5 Reuse or refresh an existing transcript
**TODO:** Document what the user is asked and what each choice does. Source: `db/db-design.md`.

### 5.6 Register, log in, and manage the profile
**TODO:** Document the steps for `/register`, `/login`, `/profile`, and `/account`. Include what guests lose when they register or log out, if anything.

## 6. Error Messages and Troubleshooting

| Situation | What the customer sees | What the agent should say |
|---|---|---|
| Video has no English captions | Clear error | Explain that TranscriptAI needs English captions and this video has none |
| Video has no accessible captions | Unavailable | Transcript availability depends on the source video |
| Invalid or unsupported URL | **TODO** | **TODO** |
| Second request while one is processing | **TODO** | Explain the one-active-request limit |
| Processing failed | **TODO** | **TODO** |

**Source:** `CLAUDE.md` section 4, `fe/src/data/homepage.ts`
**TODO:** Copy the exact error text from the UI so the agent can match it.

## 7. Accounts, Privacy, and Data

- **Guest history:** Kept for 7 days of inactivity, then removed.
- **Registered user history:** Kept permanently.
- **Shared video metadata and English transcripts:** Stored once per video ID and reused across users.
- **Transcript versions:** Preserved.

**Source:** `db/db-design.md`, `PRODUCT.md`
**TODO:** Link the official privacy policy and terms of service. The agent should point users to them rather than summarize legal text from memory.
**TODO:** Confirm how a user can delete their own history and collections, if at all.

## 8. Pricing and Billing

- **Staging:** Same plan rules and limits as production. No payment.
- **Plans:** Free is the default for every account. Pro is assigned by an admin for 30 days and renewed only by an admin. See `docs/subscription-plans.md`.
- **Future:** Premium plans may allow multiple concurrent requests.

**Source:** `CLAUDE.md` section 4
**TODO:** Decide what the agent says about pricing before launch. Until then, it should say that pricing has not been announced.

## 9. Frequently Asked Questions (Current Website FAQ)

These six entries are already on the website. They are the starting point for the knowledge base. Burmese versions are in `fe/src/data/homepage.my.ts`.

**Q: What is TranscriptAI?**
A: TranscriptAI helps you understand YouTube videos through transcripts, translations, AI summaries, and key insights.

**Q: How do I generate a transcript?**
A: Paste a supported YouTube video URL into the input field and select Get Transcript & Summary.

**Q: Can I jump to a specific part of the video?**
A: Yes. Click a transcript timestamp to navigate to the corresponding part of the video.

**Q: Can I translate a transcript?**
A: Yes, on the Pro plan. English transcripts can be translated to Burmese. Other languages are not confirmed yet.
**TODO:** Replace this answer with specific languages once confirmed.

**Q: Can AI summarize a video?**
A: Yes. Every account can generate an AI summary (10 per 24 hours for Guest and Free). Pro also includes key insights and structured notes (50 AI requests per 24 hours, shared across AI features).

**Q: Why can't I get a transcript from some videos?**
A: Some videos do not provide accessible captions or subtitles. Transcript availability depends on the source video.

### Questions to add
- [ ] Is TranscriptAI free to use? (Answer depends on section 8.)
- [ ] Do I need an account to use it?
- [ ] What does a guest lose if they don't come back for 7 days?
- [ ] Can I delete my history?
- [ ] Why is the summary different from the transcript?
- [ ] Can I use it on a phone?
- [ ] What should I do if I find a wrong translation?
- [ ] **Add real customer questions from the support inbox.**

## 10. Contact and Escalation

- **Support email:** `transcriptaidev@gmail.com` (from `fe/src/data/contact.ts`, shown on the Contact page)
- **Contact page:** `/contact`

**Rule for the agent:** If the answer is not in this file, say so and give the support email. Do not guess.

**TODO:** Confirm the expected response time to show customers.

## 11. Website Pages (For Routing Questions)

| Route | Purpose |
|---|---|
| `/` | Homepage with the URL input and FAQ |
| `/transcript/[videoId]` | Transcript and summary result |
| `/library` | Saved videos and collections |
| `/login` | Sign in |
| `/register` | Create an account |
| `/profile` | User profile |
| `/account` | Account settings |
| `/contact` | Contact page |

`/dev/speakers` is a development page and should not be referenced to customers.

**Source:** `fe/src/app/`

## 12. Entry Template

Use this format for each new item:

```markdown
### <Short title>
- **Category:** Feature / How-to / Error / Account / Privacy / Billing / Other
- **Language:** EN / MY
- **Question:** <what a customer asks>
- **Answer:** <the approved answer, 1–3 sentences>
- **Source:** <file, page, or person who confirmed it>
- **Status:** Draft / Verified
- **Last reviewed:** YYYY-MM-DD
```

## 13. Collection Checklist

- [x] Product scope and MVP features (`PRODUCT.md`)
- [x] Current website FAQ (`fe/src/data/homepage.ts`)
- [x] Support contact (`fe/src/data/contact.ts`)
- [x] Retention rules (`db/db-design.md`)
- [x] Known limits (`CLAUDE.md`)
- [ ] Burmese FAQ reviewed
- [ ] Live website pages crawled and text saved
- [ ] Each how-to step tested in the product
- [ ] Exact error messages copied from the UI
- [ ] Terms of service and privacy policy linked
- [ ] Pricing answer approved
- [ ] Real customer questions collected from support inbox
- [ ] Reviewer sign-off on all **Verified** items
