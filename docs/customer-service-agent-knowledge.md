# TranscriptAI Customer-Service Agent Knowledge (Chunked)

Written for: the customer-service agent's knowledge loader (retrieval chunks) and the team who reviews them.

Snapshot date: 2026-12-08. Built from `docs/customer-service-knowledge-base.md`, `docs/product.md`, and `docs/subscription-plans.md` (approved 2026-12-08), and checked against `fe/src/data/contact.ts`, `fe/src/data/homepage.ts`, and `nodejs-service/src/ai/functions/daily-limit.ts`.

## How to use this file

- Each `## K-` section is one chunk. Chunks are self-contained, so each can be indexed on its own.
- **Status** controls what the agent may say:
  - `Verified`: the agent may answer the customer with this text.
  - `Draft`: the agent may describe the fact but must not promise it.
  - `Proposed` or `TBD`: the agent must not state it as fact. It may say the detail is not final.
  - `Conflict`: do not publish until the team resolves it.
- **Applies to** says which user type the chunk covers: All, Guest, Free, Pro, Registered, Admin.
- Customer-facing answers use plain language. Source paths are for reviewers only.

---

## 0. Plan Rules (Approved) and Open Items

**Approved by product owner (2026-12-08):**
- Three account types: **Guest** (not registered), **Free** (default for every registered account), and **Pro** (assigned by an admin).
- **Guest:** AI summary only, **10 per 24-hour window**.
- **Free:** AI summary only, **10 per 24-hour window**.
- **Pro:** **every AI feature** (AI summary, key insights, structured notes, Burmese translation), **50 per 24-hour window**, one shared pool. Collections are also Pro.
- **Pro lasts 30 days** from the admin's assignment, then returns to Free.
- **Limits use a 24-hour window** that starts at the user's first AI request. No timezone is needed.
- **Cached requests do not count.** Whether failed requests count is still open (O5).
- **Pro renewal** is done only by an admin. Nothing renews automatically.
- The same rules apply in **staging**.
- Customers cannot buy or upgrade themselves. Pro is managed by an admin.

**Open items:**

| # | Topic | Open question | Chunks affected |
|---|---|---|---|
| O7 | Admin setup | Who creates the first admin? | Internal |
| O8 | Collections | What happens to collections when Pro ends? | K-24 |
| O9 | Pricing | Pricing wording before launch. | K-40 |
| O10 | Code | Done for registered users: per-plan limits (10 / 10 / 50), 24-hour window from the first request, Pro 30-day expiry, admin-only renewal. Guests are counted per browser session (cookie). | K-43 |

**Resolved:** O12 (guests are counted per browser session; a new browser is a new guest), O2 (Pro 50 is one shared pool across AI features), O4 (24-hour window from first request, no timezone), O5 (failed requests and cached requests do not count; a clean transcript counts as one request), O6 (admin-only renewal).
| O11 | Chat status | Chat is built and saves conversations. It answers once the agent server is connected. Check before promising. | K-52 |

---

## 1. Product Overview

## K-01 What is TranscriptAI?
- **Applies to:** All
- **Category:** Product
- **Language:** EN
- **Status:** Verified
- **Question:** What is TranscriptAI? What does it do?
- **Answer:** TranscriptAI helps you understand long YouTube videos quickly. It gives you the transcript and an AI summary, and Pro adds key insights, structured notes, and translation, so you can get the main points without watching the whole video.
- **Source:** `PRODUCT.md`, `docs/customer-service-knowledge-base.md` §2, `fe/src/data/homepage.ts`

## K-02 Tagline and purpose
- **Applies to:** All
- **Category:** Product
- **Language:** EN
- **Status:** Verified
- **Question:** What is the idea behind TranscriptAI?
- **Answer:** TranscriptAI is built for understanding, not just downloading transcripts. Our tagline is "Watch Less. Understand More."
- **Source:** `PRODUCT.md` §6, `CLAUDE.md` §1

## K-03 Who it is for
- **Applies to:** All
- **Category:** Product
- **Language:** EN
- **Status:** Verified
- **Question:** Who is TranscriptAI for?
- **Answer:** TranscriptAI is for students and learners, developers and technology professionals, professionals and researchers, and content creators who need to understand long videos quickly.
- **Source:** `docs/product.md` §2

## K-04 Website languages
- **Applies to:** All
- **Category:** Product
- **Language:** EN
- **Status:** Verified
- **Question:** What language does the website support?
- **Answer:** The website is available in English and Burmese. You can switch languages in the navigation bar.
- **Source:** `docs/product.md` §7, `fe/src/components/layout/Navbar.tsx`

---

## 2. Supported Features

## K-10 Submit a YouTube video
- **Applies to:** All
- **Category:** Feature
- **Language:** EN
- **Status:** Verified
- **Question:** What can I paste to get a transcript?
- **Answer:** You can paste a YouTube video URL or a video ID into the input field on the homepage.
- **Source:** `docs/customer-service-knowledge-base.md` §3, `CLAUDE.md` §4

## K-11 Transcript, timestamps, and copying
- **Applies to:** All
- **Category:** Feature
- **Language:** EN
- **Status:** Verified
- **Question:** Can I read the transcript, jump to a moment, or copy it?
- **Answer:** Yes. The transcript shows speaker turns and timestamps. Click a timestamp to open the video at that point. You can also copy the transcript. These features are not limited by the daily AI limit.
- **Source:** `docs/customer-service-knowledge-base.md` §3, `docs/subscription-plans.md` §1, `fe/src/data/homepage.ts`

## K-12 AI summary (all accounts)
- **Applies to:** Guest, Free, Pro
- **Category:** Feature
- **Language:** EN
- **Status:** Verified
- **Question:** Can TranscriptAI summarize a video?
- **Answer:** Yes. TranscriptAI generates an AI summary from the transcript. Guests and Free accounts can use the AI summary 10 times per 24 hours. Pro accounts can use it within a higher limit of 50 AI requests per 24 hours, shared across AI features.
- **Source:** `docs/subscription-plans.md` §1, §5, `fe/src/data/homepage.ts`

## K-13 Key insights (Pro)
- **Applies to:** Pro
- **Category:** Feature
- **Language:** EN
- **Status:** Verified (Pro only)
- **Question:** Does TranscriptAI give key insights?
- **Answer:** Key insights are part of TranscriptAI Pro. Pro accounts are assigned by the TranscriptAI team. Free and guest accounts can use the AI summary only.
- **Source:** `docs/subscription-plans.md` §1

## K-14 Structured notes (Pro)
- **Applies to:** Pro
- **Category:** Feature
- **Language:** EN
- **Status:** Verified (Pro only)
- **Question:** What are structured notes?
- **Answer:** Structured notes turn the video into organized notes. They are part of TranscriptAI Pro.
- **Source:** `docs/subscription-plans.md` §1

## K-15 Clean transcript
- **Applies to:** To confirm
- **Category:** Feature
- **Language:** EN
- **Status:** Draft
- **Question:** Can I get a clean transcript?
- **Answer:** Yes. TranscriptAI can produce a clean transcript from the English captions. Confirm which plan includes it before stating a plan.
- **Source:** `PRODUCT.md` §7, `docs/product.md` §6
- **Note:** Not in the plan table. Product owner should confirm whether it is for all accounts or Pro only.

## K-16 English to Burmese translation (Pro)
- **Applies to:** Pro
- **Category:** Feature
- **Language:** EN
- **Status:** Verified (Pro only). Translation is a secondary feature. Quality is still being reviewed.
- **Question:** Can I translate a transcript to Burmese?
- **Answer:** Translation to Burmese is part of TranscriptAI Pro. The translation is still being reviewed, so wording may not be perfect.
- **Source:** `docs/subscription-plans.md` §1, `docs/customer-service-knowledge-base.md` §3

## K-17 Translation languages
- **Applies to:** All
- **Category:** Feature
- **Language:** EN
- **Status:** TBD
- **Question:** Which languages can I translate into?
- **Answer:** Do not answer with a language list yet. Say that translation is available from English to Burmese on Pro, and that the team will confirm other languages.
- **Source:** `docs/customer-service-knowledge-base.md` §5.3, `fe/src/data/homepage.ts` (FAQ wording is unspecific)

---

## 3. How to Use It

## K-20 Get a transcript and summary
- **Applies to:** All
- **Category:** How-to
- **Language:** EN
- **Status:** Verified
- **Question:** How do I generate a transcript?
- **Answer:** Paste a supported YouTube URL into the input field and select "Get Transcript & Summary." Wait for processing to finish, then read the transcript and summary.
- **Source:** `fe/src/data/homepage.ts` (FAQ), `docs/customer-service-knowledge-base.md` §5.1
- **Note:** Processing time and the waiting screen are TODO. Do not promise a time.

## K-21 Jump to a moment in the video
- **Applies to:** All
- **Category:** How-to
- **Language:** EN
- **Status:** Verified
- **Question:** Can I jump to a specific part of the video?
- **Answer:** Yes. Click a timestamp in the transcript and the video opens at that point.
- **Source:** `fe/src/data/homepage.ts` (FAQ)

## K-22 Video history
- **Applies to:** Guest, Free, Pro
- **Category:** Account
- **Language:** EN
- **Status:** Verified
- **Question:** Where do I see videos I have processed?
- **Answer:** Your history is in the library. Registered accounts keep history permanently. Guest history is kept for 7 days of inactivity.
- **Source:** `docs/product.md` §4.2, `docs/subscription-plans.md` §1, `db/db-design.md`

## K-23 Reuse or refresh an existing transcript
- **Applies to:** All
- **Category:** How-to
- **Language:** EN
- **Status:** TBD
- **Question:** I already processed this video. Can I get the old result or refresh it?
- **Answer (draft):** If the video was already processed, you can choose to reuse the stored transcript or refresh it. The team is confirming the exact screen and choices.
- **Source:** `CLAUDE.md` §4, `db/db-design.md`

## K-24 Personal collections (Pro)
- **Applies to:** Pro
- **Category:** How-to
- **Language:** EN
- **Status:** Verified that collections are Pro only. Steps are TBD.
- **Question:** How do I make a collection?
- **Answer:** Collections are part of TranscriptAI Pro. Do not give steps yet. Say the team will confirm how to create them.
- **Source:** `docs/subscription-plans.md` §1
- **Note:** Collections may not be built yet. Check `docs/product.md` §4.4 before the agent promises them.

## K-25 Register, log in, and profile
- **Applies to:** All
- **Category:** Account
- **Language:** EN
- **Status:** Draft
- **Question:** How do I create an account or log in?
- **Answer:** Use the Register page to create an account, and the Login page to sign in. Every new account starts on the Free plan. Your profile is on the Profile page and account settings are on the Account page.
- **Source:** `docs/customer-service-knowledge-base.md` §11, `fe/src/app/`, `docs/subscription-plans.md` §3
- **Note:** Steps and what a guest loses on registration are TODO.

---

## 4. Errors and Troubleshooting

## K-30 Video has no English captions
- **Applies to:** All
- **Category:** Error
- **Language:** EN
- **Status:** Verified
- **Question:** Why did I get an error for this video?
- **Answer:** TranscriptAI needs English captions. This video does not have English captions, so we cannot create a transcript for it. Audio transcription is not supported yet.
- **Source:** `CLAUDE.md` §4, `docs/customer-service-knowledge-base.md` §6

## K-31 Captions not accessible
- **Applies to:** All
- **Category:** Error
- **Language:** EN
- **Status:** Verified
- **Question:** Why can't I get a transcript from some videos?
- **Answer:** Some videos do not provide accessible captions or subtitles. Transcript availability depends on the source video.
- **Source:** `fe/src/data/homepage.ts` (FAQ)

## K-32 Only YouTube is supported
- **Applies to:** All
- **Category:** Error
- **Language:** EN
- **Status:** Verified
- **Question:** Can I use a link from another site?
- **Answer:** TranscriptAI currently supports YouTube only. Other video platforms are not supported yet.
- **Source:** `docs/product.md` §5, `CLAUDE.md` §4

## K-33 Invalid or unsupported URL
- **Applies to:** All
- **Category:** Error
- **Language:** EN
- **Status:** TBD
- **Answer (draft):** Check that the link is a YouTube video URL or video ID, then try again. Exact UI text is TODO.
- **Source:** Needs exact text from the UI.

## K-34 Second request while one is processing
- **Applies to:** All
- **Category:** Error
- **Language:** EN
- **Status:** Verified (exact UI text TBD)
- **Answer:** Only one video can be processed at a time. Wait for the current request to finish, then submit the next one.
- **Source:** `CLAUDE.md` §4, `docs/product.md` §5

## K-35 Processing failed
- **Applies to:** All
- **Category:** Error
- **Language:** EN
- **Status:** TBD
- **Answer (draft):** Something went wrong while processing the video. Please try again. If it keeps happening, contact support with the video link.
- **Source:** Needs exact text from the UI.

## K-36 Audio transcription is not supported
- **Applies to:** All
- **Category:** Feature
- **Language:** EN
- **Status:** Verified
- **Question:** Can you transcribe a video with no captions by listening to the audio?
- **Answer:** Not yet. TranscriptAI works only from existing English captions. Audio transcription is not supported.
- **Source:** `CLAUDE.md` §4, `docs/product.md` §5

## K-37 Interactive features are not available
- **Applies to:** All
- **Category:** Feature
- **Language:** EN
- **Status:** Verified
- **Question:** Can I ask questions about a video, take quizzes, or use flashcards?
- **Answer:** Not yet. Video Q&A, quizzes, and flashcards are future ideas and are not available. Do not promise them.
- **Source:** `docs/customer-service-knowledge-base.md` §4

---

## 5. Plans, Pricing, and Limits

## K-40 Is TranscriptAI free?
- **Applies to:** All
- **Category:** Billing
- **Language:** EN
- **Status:** Verified (Free exists). Pricing for Pro is not announced (O9).
- **Question:** Is TranscriptAI free to use?
- **Answer:** Yes, there is a Free plan. Creating an account is free, and every new account starts on Free. Free includes the AI summary, with 10 per 24 hours. TranscriptAI Pro is assigned by the TranscriptAI team. Pricing for Pro has not been announced.
- **Source:** `docs/subscription-plans.md` §3, §7
- **Note:** Do not say "free forever" or quote a Pro price.

## K-41 Free plan and Pro plan
- **Applies to:** All
- **Category:** Billing
- **Language:** EN
- **Status:** Verified
- **Question:** What is the difference between Free and Pro?
- **Answer:** Free is the default plan. It includes the transcript, timestamps, copying, and the AI summary, up to 10 AI summaries per 24 hours. Pro includes every AI feature (AI summary, key insights, structured notes, and Burmese translation), up to 50 AI requests per 24 hours shared across those features, plus collections. Pro is assigned by the TranscriptAI team for 30 days. Contact support if you want to ask about Pro.
- **Source:** `docs/subscription-plans.md` §1, §5

## K-42 Plan feature table (agent must not quote)
- **Applies to:** Internal only
- **Category:** Billing
- **Language:** EN
- **Status:** Verified (approved 2026-12-08, Pro pool confirmed as shared).
- **Content:**
  - Guest: transcript, timestamps, copy, AI summary (10 per 24 hours). No other AI features.
  - Free: transcript, timestamps, copy, AI summary (10 per 24 hours). No other AI features.
  - Pro: everything in Free, plus key insights, structured notes, and Burmese translation, with 50 AI requests per 24 hours shared across all AI features. Collections. Assigned for 30 days, renewed only by an admin.
- **Source:** `docs/subscription-plans.md` §1

## K-43 AI limits
- **Applies to:** All
- **Category:** Billing
- **Language:** EN
- **Status:** Verified (10 / 10 / 50). Code update is O10.
- **Question:** How many AI requests can I make?
- **Answer:** Guests and Free accounts can make 10 AI summary requests in each 24-hour period. Pro accounts can make 50 AI requests in each 24-hour period, shared across all AI features. The 24 hours start with your first AI request. If you reach your limit, you will see a message with the time the period resets.
- **Source:** `docs/subscription-plans.md` §1, §3 rule 8, §5; `nodejs-service/src/ai/functions/daily-limit.ts` (default is 20 today, see O10)

## K-44 Limit message
- **Applies to:** Guest, Free, Pro
- **Category:** Billing
- **Language:** EN
- **Status:** Verified (message approved 2026-12-08; the website shows the same wording)
- **Answer:**
  - Guest and Free: "You have used your AI summaries for this 24-hour period. Your limit resets 24 hours after your first request in this period. Pro includes more AI requests and is assigned by the TranscriptAI team."
  - Pro: "You have used your 50 AI requests for this 24-hour period. Your limit resets 24 hours after your first request in this period."
  - Pro-only feature, for guests and Free: "This AI feature is part of TranscriptAI Pro. The AI summary is available on the free plan. Pro is assigned by the TranscriptAI team."
- **Source:** `docs/subscription-plans.md` §5, §7

## K-45 Failed requests and limits
- **Applies to:** All
- **Category:** Billing
- **Language:** EN
- **Status:** Verified (product owner confirmed 2026-12-08)
- **Question:** Does a failed video use up my AI limit?
- **Answer:** No. If an AI result fails, that attempt does not count against your limit. Requests refused before the AI step, such as a video with no English captions, do not count either.
- **Source:** `docs/subscription-plans.md` §3 rule 7, §5

## K-46 Videos already processed by others
- **Applies to:** Guest, Free, Pro
- **Category:** Billing
- **Language:** EN
- **Status:** Verified
- **Question:** Does a video that is already stored use up my limit?
- **Answer:** No. If the video's transcript is already stored, the result is served from storage and does not count against your AI limit.
- **Source:** Product owner confirmation (2026-12-08), `docs/subscription-plans.md` §3 rule 7

## K-47 Pro period and renewal
- **Applies to:** Pro
- **Category:** Billing
- **Language:** EN
- **Status:** Verified
- **Question:** How long does Pro last? Does it renew?
- **Answer:** Pro lasts 30 days from the day it is assigned. After that, your account returns to Free. Pro does not renew automatically. Renewal is handled by the TranscriptAI team, so contact support if you want to continue.
- **Source:** Product owner confirmation (2026-12-08), `docs/subscription-plans.md` §3 rule 6

## K-48 Upgrading to Pro
- **Applies to:** All
- **Category:** Billing
- **Language:** EN
- **Status:** Verified
- **Question:** How do I upgrade to Pro?
- **Answer:** You cannot upgrade yourself yet. Pro is assigned by the TranscriptAI team. Contact support with your account email and we will review it.
- **Source:** `docs/subscription-plans.md` §3 rule 3, §7
- **Rule:** Never explain how to get Pro for free or how to bypass limits.

---

## 6. Accounts, Privacy, and Data

## K-50 Guest history and inactivity
- **Applies to:** Guest
- **Category:** Privacy
- **Language:** EN
- **Status:** Verified
- **Question:** What happens to my history if I don't come back?
- **Answer:** Guest history is kept for 7 days of inactivity and then removed. Create an account to keep your history permanently.
- **Source:** `docs/customer-service-knowledge-base.md` §7, `docs/product.md` §5

## K-51 Shared video data
- **Applies to:** All
- **Category:** Privacy
- **Language:** EN
- **Status:** Draft
- **Question:** Is my video's transcript stored?
- **Answer:** Video details and English transcripts are stored once per video and reused. Transcript versions are kept.
- **Source:** `docs/customer-service-knowledge-base.md` §7, `CLAUDE.md` §4
- **Note:** Describe this at a high level. Do not promise deletion of shared data.

## K-52 Support chat status
- **Applies to:** Internal
- **Category:** Other
- **Language:** EN
- **Status:** Draft (do not promise until the agent server is connected)
- **Answer:** Use the chat button at the bottom right to ask a question. Each visit starts a new chat, and earlier chats are not shown. If it does not respond, please email support.
- **Source:** `docs/product.md` §4.1 (`SupportChat`), `db/db-design.md` §4.13
- **Note:** Do not promise retention periods for chats; that decision is still open.

## K-53 Delete my history or collections
- **Applies to:** Registered
- **Category:** Privacy
- **Language:** EN
- **Status:** TBD
- **Answer (draft):** The team is confirming how to delete history and collections. Contact support to ask.
- **Source:** `docs/customer-service-knowledge-base.md` §7

## K-54 Privacy policy and terms
- **Applies to:** All
- **Category:** Privacy
- **Language:** EN
- **Status:** TBD (link missing)
- **Answer (draft):** Point the customer to the Privacy Policy and Terms of Service. Do not summarize legal text from memory. Link: TODO.
- **Source:** `docs/customer-service-knowledge-base.md` §7, §13

---

## 7. Support and Escalation

## K-60 Contact support
- **Applies to:** All
- **Category:** Other
- **Language:** EN
- **Status:** Verified
- **Question:** How do I contact TranscriptAI?
- **Answer:** Email transcriptaidev@gmail.com, or use the Contact page on the website.
- **Source:** `fe/src/data/contact.ts`, `fe/src/app/contact/`

## K-61 Response time
- **Applies to:** All
- **Category:** Other
- **Language:** EN
- **Status:** TBD
- **Answer (draft):** Do not state a response time yet.
- **Source:** `docs/customer-service-knowledge-base.md` §10

## K-62 Question not in the knowledge base
- **Applies to:** Agent behavior
- **Category:** Other
- **Language:** EN
- **Status:** Verified
- **Answer:** Say that you do not have that information, then give the support email. Do not guess.
- **Source:** `docs/customer-service-knowledge-base.md` §10

---

## 8. Routing (Website Pages)

## K-70 Pages customers may be sent to
- **Applies to:** All
- **Category:** Other
- **Language:** EN
- **Status:** Verified
- **Content:** `/` homepage with the URL input and FAQ. `/transcript/[videoId]` transcript and summary. `/library` saved videos. `/login`, `/register`, `/profile`, `/account`, `/contact`.
- **Source:** `fe/src/app/`, `docs/customer-service-knowledge-base.md` §11
- **Rule:** Do not send customers to `/dev/speakers`.

---

## 9. Burmese Content

## K-80 Burmese FAQ
- **Applies to:** All (Burmese)
- **Category:** Other
- **Language:** MY
- **Status:** Draft (review pending)
- **Source:** `fe/src/data/homepage.my.ts`
- **Note:** Burmese wording has not been reviewed. Do not load Burmese answers as Verified until a reviewer signs off. Burmese FAQ answers still describe translation as available to everyone. Update them to say it is a Pro feature.

---

## 10. Data-Loading Notes

- Each chunk is one H2 section, so use the `## K-` header as the chunk ID and the first lines as metadata.
- Load only `Verified` chunks for live customers. Load `Draft` chunks with a "confirm before saying" flag. Do not load `Proposed` or `TBD` chunks as answers. They can be used for internal routing only.
- When an open item (O2–O11) is resolved, update the chunk and its status, then bump the **Snapshot date**.
