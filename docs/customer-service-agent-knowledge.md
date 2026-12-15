# TranscriptAI Customer-Service Agent Knowledge (Chunked)

Written for: the customer-service agent's knowledge loader (retrieval chunks) and the team who reviews them.

Snapshot date: 2026-12-15. Built from `docs/customer-service-knowledge-base.md` (updated 2026-12-15), `docs/product.md` (section 6, decided 2026-12-14), and `docs/subscription-plans.md` (updated 2026-12-15). Checked against `fe/src/data/pricing.ts`, `fe/src/data/payment.ts`, `fe/src/data/contact.ts`, and `nodejs-service/src/users/functions/plan-rules.ts`.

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

## 0. Plan Rules (Decided) and Known Gaps

**Decided (product owner, 2026-12-14 and 2026-12-15):**
- Four account levels: **Guest** (not registered), **Free** (default for every registered account), **Pro 1-Month**, and **Pro 1-Year**.
- **Guest:** AI summary only, **10 uses per 24 hours**.
- **Free:** AI summary, key insights, and clean transcript, **30 uses of each per 24 hours**. No structured notes.
- **Pro 1-Month:** all four AI features (summary, key insights, clean transcript, structured notes), **100 uses of each per 24 hours**.
- **Pro 1-Year:** same as Pro 1-Month.
- **Price:** Pro 1-Month is **136 THB** or **4 USDT**. Pro 1-Year is **1,000 THB** or **36 USDT** (3 USDT a month, billed 36 USDT a year).
- **Period:** Pro 1-Month lasts **31 days**. Pro 1-Year lasts **365 days**. After that the account returns to Free.
- **Limits:** each AI feature has its own limit and its own 24-hour window, starting at the first request for that feature. Cached results and failed requests do not count. Translation does not count.
- **Renewal:** Pro does not renew automatically. A new payment starts a new period.
- **Payment:** USDT (TRC20 on TRON) or Thai bank transfer, both approved by hand by an admin. No online card payment.
- **Refunds:** none once a Pro plan has been activated.
- **Activation:** a target of about 5 minutes after a USDT payment is checked, and about 2 minutes after a bank transfer is confirmed. A target, not a guarantee.

**Known gaps (team only, not for customers):**
- The backend still enforces **40 AI requests per 24 hours, shared across AI features**, for Free and Pro. The chunks below quote the decided limits (30 and 100 per feature). This must be fixed in code before live use. See `docs/product.md` section 9.
- The website shows the plans as "Monthly" and "Yearly". The agent uses "Pro 1-Month" and "Pro 1-Year". Align the website wording.
- Collections are not in the MVP (`docs/product.md` section 3).

**Open items:**
| # | Topic | Open question | Chunks affected |
|---|---|---|---|
| O7 | Admin setup | Who creates the first admin? | Internal |
| O8 | Collections | Not in MVP. Decide later. | K-24 |
| O9 | Pricing wording | Decided 2026-12-15 (136 THB / 1,000 THB; 4 / 36 USDT). Wording on the pricing page still to align. | K-40, K-48 |
| O10 | Code | Per-feature limits (30 / 100) not yet in code (code enforces 40 shared). | K-12, K-43 |
| O11 | Chat status | Support chat is built. It answers once the agent server is connected. | K-52 |
| O13 | Wrong amount | Exact handling of wrong amount or network is a draft rule. | K-57 |

**Resolved (2026-12-15):** O9 (prices and period), O12 (no auto-renew, renewal by new payment), refund rule, payment names, activation wording.

---

## 1. Product Overview

## K-01 What is TranscriptAI?
- **Applies to:** All
- **Category:** Product
- **Language:** EN
- **Status:** Verified
- **Question:** What is TranscriptAI? What does it do?
- **Answer:** TranscriptAI helps you understand long YouTube videos quickly. It gives you the full transcript and an AI summary. Free adds key insights and clean transcripts, and Pro adds structured notes, so you can get the main points without watching the whole video.
- **Source:** `docs/customer-service-knowledge-base.md` sections 2 and 3

## K-02 Tagline and purpose
- **Applies to:** All
- **Category:** Product
- **Language:** EN
- **Status:** Verified
- **Question:** What is the idea behind TranscriptAI?
- **Answer:** TranscriptAI is built for understanding, not just downloading transcripts. Our tagline is "Watch Less. Understand More."
- **Source:** `docs/product.md` section 1

## K-03 Who it is for
- **Applies to:** All
- **Category:** Product
- **Language:** EN
- **Status:** Verified
- **Question:** Who is TranscriptAI for?
- **Answer:** TranscriptAI is for students and learners, developers and technology professionals, professionals and researchers, and content creators who need to understand long videos quickly.
- **Source:** `docs/product.md` section 2

## K-04 Website languages
- **Applies to:** All
- **Category:** Product
- **Language:** EN
- **Status:** Verified
- **Question:** What language does the website support?
- **Answer:** The website is available in English and Burmese. You can switch languages in the navigation bar.
- **Source:** `docs/product.md` section 4, `fe/src/components/layout/Navbar.tsx`

---

## 2. Supported Features

## K-10 Submit a YouTube video
- **Applies to:** All
- **Category:** Feature
- **Language:** EN
- **Status:** Verified
- **Question:** What can I paste to get a transcript?
- **Answer:** You can paste a YouTube video URL or a video ID into the input field on the homepage.
- **Source:** `docs/customer-service-knowledge-base.md` section 3

## K-11 Transcript, timestamps, and copying
- **Applies to:** All
- **Category:** Feature
- **Language:** EN
- **Status:** Verified
- **Question:** Can I read the transcript, jump to a moment, or copy it?
- **Answer:** Yes. The transcript shows speaker turns and timestamps. Click a timestamp to open the video at that point. You can also copy the transcript. These features are not limited by the AI limit.
- **Source:** `docs/customer-service-knowledge-base.md` section 3, `docs/subscription-plans.md` section 1

## K-12 AI summary (all accounts)
- **Applies to:** Guest, Free, Pro
- **Category:** Feature
- **Language:** EN
- **Status:** Verified (limits quoted are the decided limits; code update is O10)
- **Question:** Can TranscriptAI summarize a video?
- **Answer:** Yes. TranscriptAI creates an AI summary from the transcript. Guests can make 10 AI summaries per 24 hours. Free accounts get 30 uses per 24 hours. Pro accounts get 100 uses per 24 hours.
- **Source:** `docs/subscription-plans.md` sections 1 and 5, `docs/customer-service-knowledge-base.md` section 4

## K-13 Key insights (Free and Pro)
- **Applies to:** Free, Pro
- **Category:** Feature
- **Language:** EN
- **Status:** Verified
- **Question:** Does TranscriptAI give key insights?
- **Answer:** Yes. Free accounts get key insights, 30 uses per 24 hours. Pro accounts get 100 uses per 24 hours.
- **Source:** `docs/product.md` section 3, `docs/subscription-plans.md` section 1

## K-14 Structured notes (Pro)
- **Applies to:** Pro
- **Category:** Feature
- **Language:** EN
- **Status:** Verified (Pro only)
- **Question:** What are structured notes? Is it in Free?
- **Answer:** Structured notes turn the video into organized notes. They are part of TranscriptAI Pro, with 100 uses per 24 hours. Free does not include structured notes.
- **Source:** `docs/product.md` sections 3 and 6.1

## K-15 Clean transcript (Free and Pro)
- **Applies to:** Free, Pro
- **Category:** Feature
- **Language:** EN
- **Status:** Verified
- **Question:** Can I get a clean transcript?
- **Answer:** Yes. Free accounts get a clean transcript, 30 uses per 24 hours. Pro accounts get 100 uses per 24 hours.
- **Source:** `docs/product.md` section 3, `docs/subscription-plans.md` section 1

## K-16 Translation (all accounts)
- **Applies to:** All
- **Category:** Feature
- **Language:** EN
- **Status:** Verified (product.md section 3). Note: the homepage FAQ and the Burmese FAQ still say Pro only. Fix those pages before launch (see K-80).
- **Question:** Can I translate a transcript to Burmese or English?
- **Answer:** Yes. You can translate a transcript to Burmese or English. Translation is available on every account, and it does not count toward your AI limit. The Burmese translation is still being reviewed, so wording may not be perfect.
- **Source:** `docs/product.md` section 3, `fe/src/data/pricing.ts`

## K-17 Translation languages
- **Applies to:** All
- **Category:** Feature
- **Language:** EN
- **Status:** TBD
- **Question:** Which languages can I translate into?
- **Answer:** Say that translation is available to Burmese or English. Do not give a longer language list. The team will confirm other languages.
- **Source:** `docs/customer-service-knowledge-base.md` section 5.3

---

## 3. How to Use It

## K-20 Get a transcript and summary
- **Applies to:** All
- **Category:** How-to
- **Language:** EN
- **Status:** Verified
- **Question:** How do I generate a transcript?
- **Answer:** Paste a supported YouTube URL into the input field and select "Get Transcript & Summary." Wait for processing to finish, then read the transcript and summary.
- **Source:** `fe/src/data/homepage.ts` (FAQ), `docs/customer-service-knowledge-base.md` section 5.1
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
- **Source:** `docs/product.md` section 7, `docs/subscription-plans.md` section 1

## K-23 Reuse or refresh an existing transcript
- **Applies to:** All
- **Category:** How-to
- **Language:** EN
- **Status:** TBD
- **Question:** I already processed this video. Can I get the old result or refresh it?
- **Answer (draft):** If the video was already processed, you can choose to reuse the stored transcript or refresh it. The team is confirming the exact screen and choices.
- **Source:** `CLAUDE.md` section 4, `db/db-design.md`

## K-24 Personal collections (not in the MVP)
- **Applies to:** All
- **Category:** Feature
- **Language:** EN
- **Status:** Not in MVP. Do not promise.
- **Question:** How do I make a collection?
- **Answer:** Collections are not available yet. Do not describe them as a feature or give steps.
- **Source:** `docs/product.md` section 3 (not in MVP)

## K-25 Register, log in, and profile
- **Applies to:** All
- **Category:** Account
- **Language:** EN
- **Status:** Verified
- **Question:** How do I create an account or log in?
- **Answer:** Use the Register page to create an account, and the Login page to sign in. Every new account starts on the Free plan. Add your name in your profile before you pay for Pro, because we match payments to accounts by name. Your profile is on the Profile page.
- **Source:** `docs/customer-service-knowledge-base.md` sections 5.6 and 11, `fe/src/app/payment/page.tsx`
- **Note:** What a guest loses on registration is TBD.

---

## 4. Errors and Troubleshooting

## K-30 Video has no captions
- **Applies to:** All
- **Category:** Error
- **Language:** EN
- **Status:** Verified
- **Question:** Why did I get an error for this video?
- **Answer:** TranscriptAI needs captions to make a transcript. This video does not have captions, so we cannot create a transcript for it. Audio transcription is not supported yet.
- **Source:** `CLAUDE.md` section 4, `docs/customer-service-knowledge-base.md` section 6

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
- **Source:** `docs/product.md` section 7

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
- **Source:** `CLAUDE.md` section 4, `docs/product.md` section 7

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
- **Answer:** Not yet. TranscriptAI works only from the video's captions. Audio transcription is not supported.
- **Source:** `CLAUDE.md` section 4, `docs/product.md` section 7

## K-37 Interactive features are not available
- **Applies to:** All
- **Category:** Feature
- **Language:** EN
- **Status:** Verified
- **Question:** Can I ask questions about a video, take quizzes, or use flashcards? Can I chat with AI about a transcript?
- **Answer:** Not yet. Video Q&A, quizzes, flashcards, and chat with AI about a transcript are not available. Do not promise them.
- **Source:** `docs/customer-service-knowledge-base.md` section 4, `docs/product.md` section 6 and 10

---

## 5. Plans, Pricing, and Limits

## K-40 Is TranscriptAI free? How much is Pro?
- **Applies to:** All
- **Category:** Billing
- **Language:** EN
- **Status:** Verified (decided 2026-12-14; confirmed 2026-12-15)
- **Question:** Is TranscriptAI free to use? How much does Pro cost?
- **Answer:** Yes, there is a Free plan, and creating an account is free. Pro 1-Month costs 136 THB or 4 USDT, for 31 days. Pro 1-Year costs 1,000 THB or 36 USDT, for 365 days.
- **Source:** `docs/subscription-plans.md` sections 1 and 6.1, `fe/src/data/pricing.ts`
- **Note:** Do not say "free forever". Quote the prices as written.

## K-41 Free plan and Pro plan (the benefit)
- **Applies to:** All
- **Category:** Billing
- **Language:** EN
- **Status:** Verified
- **Question:** What is the difference between Free and Pro?
- **Answer:** Free is the default plan. It includes the transcript, timestamps, copying, translation, and 30 uses per 24 hours of each of the AI summary, key insights, and clean transcript. Pro includes everything in Free, plus structured notes, and 100 uses per 24 hours of each AI feature. Pro 1-Month is 136 THB for 31 days, and Pro 1-Year is 1,000 THB for 365 days. Choose a plan at https://transcriptai.dev/pricing.
- **Source:** `docs/subscription-plans.md` sections 1 and 5, `docs/product.md` section 6.1

## K-42 Plan feature table (agent must not quote as a table)
- **Applies to:** Internal only
- **Category:** Billing
- **Language:** EN
- **Status:** Verified (updated 2026-12-15)
- **Content:**
  - Guest: transcript, timestamps, copy, translation, AI summary (10 per 24 hours). No other AI features.
  - Free: transcript, timestamps, copy, translation, AI summary, key insights, clean transcript (each 30 per 24 hours). No structured notes.
  - Pro 1-Month and Pro 1-Year: everything in Free, plus structured notes. Each AI feature 100 per 24 hours. Pro 1-Month 31 days; Pro 1-Year 365 days.
- **Source:** `docs/subscription-plans.md` section 1

## K-43 AI limits
- **Applies to:** All
- **Category:** Billing
- **Language:** EN
- **Status:** Verified (30 / 100 per feature). Code still enforces 40 shared until O10 is done.
- **Question:** How many AI requests can I make?
- **Answer:** Guests can make 10 AI summaries per 24 hours. Free accounts can use the AI summary, key insights, and clean transcript, 30 times each per 24 hours. Pro accounts can use each AI feature 100 times per 24 hours. Each feature has its own 24-hour window, which starts with your first request for that feature. Cached results and failed requests do not count.
- **Source:** `docs/product.md` section 6, `docs/subscription-plans.md` section 5

## K-44 Limit message
- **Applies to:** Guest, Free, Pro
- **Category:** Billing
- **Language:** EN
- **Status:** Verified (decided 2026-12-14)
- **Answer:**
  - All users, with their own limit: "You have reached your AI limit of {limit} for this 24-hour period. Please try again later." `{limit}` is 10 for a guest, 30 for Free, or 100 for Pro.
  - Guest or Free asks for a Pro-only feature (structured notes): "This AI feature is available on Pro."
  - Guest asks for a signed-in feature: "Sign in to use this AI feature."
- **Source:** `docs/product.md` section 6 (messages)

## K-45 Failed requests and limits
- **Applies to:** All
- **Category:** Billing
- **Language:** EN
- **Status:** Verified (product owner confirmed 2026-12-08)
- **Question:** Does a failed video use up my AI limit?
- **Answer:** No. If an AI result fails, that attempt does not count against your limit. Requests refused before the AI step, such as a video with no captions, do not count either.
- **Source:** `docs/subscription-plans.md` section 5.2

## K-46 Videos already processed by others
- **Applies to:** Guest, Free, Pro
- **Category:** Billing
- **Language:** EN
- **Status:** Verified
- **Question:** Does a video that is already stored use up my limit?
- **Answer:** No. If the video's transcript is already stored, the result is served from storage and does not count against your AI limit.
- **Source:** `docs/subscription-plans.md` section 3 rule 8

## K-47 Pro period and renewal
- **Applies to:** Pro
- **Category:** Billing
- **Language:** EN
- **Status:** Verified
- **Question:** How long does Pro last? Does it renew?
- **Answer:** Pro 1-Month lasts 31 days, and Pro 1-Year lasts 365 days, from when your payment is activated. After that, your account returns to Free. Pro does not renew automatically. To renew, make a new payment in the same way (see K-48).
- **Source:** `docs/subscription-plans.md` sections 1 and 3, `docs/product.md` section 6.1

## K-48 How to pay for Pro (the main answer)
- **Applies to:** All
- **Category:** Billing
- **Language:** EN
- **Status:** Verified (decided 2026-12-15)
- **Question:** How can I pay for Pro? How can I make a payment? How do I upgrade?
- **Answer:** Here is how to upgrade:
  1. Choose a plan at https://transcriptai.dev/pricing. Pick Pro 1-Month or Pro 1-Year, then select Request Pro.
  2. Sign in and add your name in your profile. We need your name to match your payment to your account.
  3. Open the payment page for your plan: Pro 1-Month at https://transcriptai.dev/payment?plan=monthly, or Pro 1-Year at https://transcriptai.dev/payment?plan=yearly.
  4. Pay in one of two ways: USDT (see K-49), or Thai bank transfer (see K-55).
  5. Email transcriptaidev@gmail.com with your payment proof and your user name. Our team checks the payment and activates Pro. See K-56 for the time.
- **Source:** `fe/src/data/pricing.ts`, `fe/src/data/payment.ts`, `docs/product.md` sections 6.3 and 6.4
- **Rule:** Never explain how to get Pro for free or how to bypass limits.

## K-49 Pay with USDT (crypto)
- **Applies to:** All
- **Category:** Billing
- **Language:** EN
- **Status:** Verified (decided 2026-12-14)
- **Question:** How do I pay with crypto? Which coin and network?
- **Answer:** Pay with USDT on the TRON network (TRC20) only. Send the exact amount: 4 USDT for Pro 1-Month, or 36 USDT for Pro 1-Year. Send it to the wallet address on the payment page (https://transcriptai.dev/payment?plan=monthly or https://transcriptai.dev/payment?plan=yearly). Other coins or networks may be lost. Then email transcriptaidev@gmail.com with a screenshot that shows the transaction ID, and your user name.
- **Source:** `fe/src/data/payment.ts`, `docs/product.md` section 6.3
- **Note:** The wallet address is shown on the payment page only. Do not write it in chat.

## K-55 Pay by Thai bank transfer
- **Applies to:** All
- **Category:** Billing
- **Language:** EN
- **Status:** Verified (decided 2026-12-14)
- **Question:** Can I pay by bank transfer? I don't have a crypto wallet.
- **Answer:** Yes. Open the payment page for your plan (https://transcriptai.dev/payment?plan=monthly or https://transcriptai.dev/payment?plan=yearly) and select "Request by email". Your plan is filled in for you. We will reply with a Thai bank QR code and the amount: 136 THB for Pro 1-Month, or 1,000 THB for Pro 1-Year. Pay by bank transfer, and we activate your plan after we confirm the payment.
- **Source:** `fe/src/data/payment.ts`, `docs/product.md` section 6.4

## K-56 How long until Pro is activated?
- **Applies to:** All
- **Category:** Billing
- **Language:** EN
- **Status:** Verified (as a target, not a guarantee)
- **Question:** How long does it take to activate Pro?
- **Answer:** We aim to activate Pro about 5 minutes after we check a USDT payment, and about 2 minutes after we confirm a bank transfer. These are targets, not guaranteed times. Our team activates Pro by hand, so it can take longer when the team is busy or outside working hours.
- **Source:** `docs/product.md` sections 6.3 and 6.4
- **Rule:** Say "aim" or "target". Never promise an exact time.

## K-57 Refunds and wrong payments
- **Applies to:** All
- **Category:** Billing
- **Language:** EN
- **Status:** Refund rule Verified (2026-12-15). Wrong-amount rule is Draft (O13).
- **Question:** Can I get a refund? I sent the wrong amount.
- **Answer:** We do not give refunds once a Pro plan has been activated. If you sent the wrong amount, or used the wrong coin or network, email transcriptaidev@gmail.com with your payment screenshot and your user name. Pro cannot be activated until the correct payment is received.
- **Source:** `docs/subscription-plans.md` section 6.4, `docs/product.md` section 6.3 (draft rule, open item 9)
- **Rule:** Do not promise a refund, and do not promise to approve a payment that is wrong in amount or network.

---

## 6. Accounts, Privacy, and Data

## K-50 Guest history and inactivity
- **Applies to:** Guest
- **Category:** Privacy
- **Language:** EN
- **Status:** Verified
- **Question:** What happens to my history if I don't come back?
- **Answer:** Guest history is kept for 7 days of inactivity and then removed. Create an account to keep your history permanently.
- **Source:** `docs/customer-service-knowledge-base.md` section 7, `docs/product.md` section 7

## K-51 Shared video data
- **Applies to:** All
- **Category:** Privacy
- **Language:** EN
- **Status:** Draft
- **Question:** Is my video's transcript stored?
- **Answer:** Video details and transcripts are stored once per video and reused. Transcript versions are kept.
- **Source:** `docs/customer-service-knowledge-base.md` section 7, `CLAUDE.md` section 4
- **Note:** Describe this at a high level. Do not promise deletion of shared data.

## K-52 Support chat status
- **Applies to:** Internal
- **Category:** Other
- **Language:** EN
- **Status:** Draft (do not promise until the agent server is connected)
- **Answer:** Use the chat button at the bottom right to ask a question. Each visit starts a new chat, and earlier chats are not shown. If it does not respond, please email support.
- **Source:** `docs/product.md` section 4 (`SupportChat`)
- **Note:** Do not promise retention periods for chats; that decision is still open.

## K-53 Delete my history
- **Applies to:** Registered
- **Category:** Privacy
- **Language:** EN
- **Status:** TBD
- **Answer (draft):** The team is confirming how to delete history. Contact support to ask.
- **Source:** `docs/customer-service-knowledge-base.md` section 7

## K-54 Privacy policy and terms
- **Applies to:** All
- **Category:** Privacy
- **Language:** EN
- **Status:** TBD (link missing)
- **Answer (draft):** Point the customer to the Privacy Policy and Terms of Service. Do not summarize legal text from memory. Link: TODO (the documents are `docs/privacy-policy.md` and `docs/terms-of-service.md`; the website links are not yet confirmed).
- **Source:** `docs/customer-service-knowledge-base.md` sections 7 and 13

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
- **Source:** `docs/customer-service-knowledge-base.md` section 10

## K-62 Question not in the knowledge base
- **Applies to:** Agent behavior
- **Category:** Other
- **Language:** EN
- **Status:** Verified
- **Answer:** Say that you do not have that information, then give the support email. Do not guess.
- **Source:** `docs/customer-service-knowledge-base.md` section 10

---

## 8. Routing (Website Pages)

## K-70 Pages customers may be sent to
- **Applies to:** All
- **Category:** Other
- **Language:** EN
- **Status:** Verified
- **Content:** `/` homepage with the URL input and FAQ. `/transcript/[videoId]` transcript and summary. `/library` saved videos. `/pricing` plans and prices. `/payment?plan=monthly` and `/payment?plan=yearly` payment pages for Pro 1-Month and Pro 1-Year (sign-in and a profile name required). `/login`, `/register`, `/profile`, `/account`, `/contact`.
- **Source:** `fe/src/app/`, `docs/customer-service-knowledge-base.md` section 11
- **Rule:** Do not send customers to `/dev/speakers`.

---

## 9. Burmese Content

## K-80 Burmese FAQ
- **Applies to:** All (Burmese)
- **Category:** Other
- **Language:** MY
- **Status:** Draft (review pending)
- **Source:** `fe/src/data/homepage.my.ts`
- **Note:** Burmese wording has not been reviewed. Do not load Burmese answers as Verified until a reviewer signs off. The Burmese FAQ still describes translation as a Pro feature and still gives the old limits. Update it to match K-16 and K-43. The payment page Burmese text (`fe/src/data/payment.ts`) already has the plan amounts and needs the same review.

---

## 10. Data-Loading Notes

- Each chunk is one H2 section, so use the `## K-` header as the chunk ID and the first lines as metadata.
- Load only `Verified` chunks for live customers. Load `Draft` chunks with a "confirm before saying" flag. Do not load `Proposed` or `TBD` chunks as answers. They can be used for internal routing only.
- Do not load `Not in MVP` chunks (K-24) as answers.
- When an open item (O8, O10, O11, O13) is resolved, update the chunk and its status, then bump the **Snapshot date**.
