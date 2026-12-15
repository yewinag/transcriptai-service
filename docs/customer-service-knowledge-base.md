# TranscriptAI Customer Service Knowledge Base (Source Collection)

> **Superseded.** The source the customer-service agent loads is `agentive-py-service/data/knowledge/customer-service-knowledge-base.md`. Edit that file, not this one. This copy keeps the team notes and the older structure, for review only.

Written for: the team collecting and reviewing facts before they are loaded into the customer-service agent.

Status: updated 2026-12-15. Plan facts follow `docs/subscription-plans.md` (updated 2026-12-15) and `docs/product.md` section 6 (decided 2026-12-14). The chunked version the agent loads is `docs/customer-service-agent-knowledge.md`, which is built from this file. Items marked **TODO** need an answer from the team. Do not publish answers to customers until the item is marked **Verified**.

---

## 1. Purpose

This file collects the facts the customer-service agent will use to answer questions about the TranscriptAI website. Each item should be short, self-contained, and traceable to a source.

## 2. Product Overview

- **Name:** TranscriptAI
- **Tagline:** Watch Less. Understand More.
- **What it does:** Helps users understand long-form YouTube videos through transcripts, translations, AI summaries, key insights, clean transcripts, and structured notes.
- **Languages:** The website UI supports English and Burmese.
- **Source:** `docs/product.md` sections 1 and 3, `CLAUDE.md`

## 3. Supported Features (MVP)

| Feature | Status | Notes |
|---|---|---|
| YouTube URL submission | Available | Users can paste a YouTube URL or video ID |
| Video metadata extraction | Available | |
| Transcript extraction | Available | Works when the video has captions. Any caption language is accepted (`docs/product.md` section 7) |
| Timestamp navigation | Available | Click a timestamp to jump to that part of the video |
| Transcript copying | Available | |
| Translation to Burmese or English | Available, all accounts | Not counted toward the AI limit. Quality of the Burmese is still being reviewed |
| AI summary | Available | Guest: 10 per 24 hours. Free: 30 per 24 hours. Pro: 100 per 24 hours |
| Key insights | Available, Free and Pro | Free: 30 per 24 hours. Pro: 100 per 24 hours |
| Clean transcript | Available, Free and Pro | Free: 30 per 24 hours. Pro: 100 per 24 hours |
| Structured notes | Available, Pro only | Pro: 100 per 24 hours. Free does not include structured notes |
| Personal collections | Not in the MVP yet | Do not promise them |
| Video history | Registered users: permanent. Guests: 7 days of inactivity | |

**Source:** `docs/product.md` section 3 (MVP scope, approved 2026-12-11), `docs/subscription-plans.md` section 1, `fe/src/data/pricing.ts`

## 4. Known Limits (The Agent Must State These Clearly)

- Only **YouTube** videos are supported. Other platforms are not supported.
- A transcript needs **captions**. Videos without captions return an error.
- **Audio transcription (Whisper) is not supported.** The agent must not suggest it.
- **One active processing request** per user or guest at a time.
- **AI limits (decided 2026-12-14):** each AI feature has its own limit and its own 24-hour window that starts at the first request for that feature. Guest: 10 AI summaries. Free: 30 uses of each of the summary, key insights, and clean transcript. Pro: 100 uses of each AI feature. Cached results and failed requests do not count.
- **Plan access:** Structured notes are Pro only. Free and guests do not get structured notes.
- **Interactive video Q&A, quizzes, and flashcards are not available.** They are future ideas only. The agent must not promise them.
- **Chat with AI about a video's transcript is not available** (frozen by the product owner, 2026-12-14). Do not promise it.
- **Some videos have no accessible captions.** Transcript availability depends on the source video.

**Team note (not for customers):** The backend still enforces 40 AI requests per 24 hours shared across features until the code change is made (`docs/product.md` section 9). The agent quotes the decided 30 and 100 limits. Do not launch the agent to live customers before that code change is live, or the limit message will not match what the agent says.

**Source:** `docs/product.md` sections 6 and 9, `docs/subscription-plans.md` section 5, `fe/src/data/pricing.ts`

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
**TODO:** Confirm the exact steps. The FAQ says availability "will depend on the supported translation service", which is not specific enough for customers. The approved answer is: translation to Burmese or English, for all accounts.

### 5.4 Create a personal collection
**Not in the MVP yet.** Do not give steps.

### 5.5 Reuse or refresh an existing transcript
**TODO:** Document what the user is asked and what each choice does. Source: `db/db-design.md`.

### 5.6 Register, log in, and manage the profile
1. Use `/register` to create an account. Every new account starts on Free.
2. Use `/login` to sign in.
3. Add your name in `/profile`. Your name is needed for Pro payments (see 5.7).

**TODO:** Confirm what guests lose when they register, and what happens to a guest's history when they log in.

### 5.7 Upgrade to Pro and pay (decided 2026-12-15)
1. Go to the pricing page: https://transcriptai.dev/pricing. Choose **Pro 1-Month** or **Pro 1-Year**.
2. Select **Request Pro**. This opens the payment page for your plan:
   - Pro 1-Month: https://transcriptai.dev/payment?plan=monthly
   - Pro 1-Year: https://transcriptai.dev/payment?plan=yearly
3. Sign in, and add your name in your profile. The payment page asks for a name because we match each payment to an account by name.
4. Pay by one of the two methods on the payment page:
   - **USDT (TRC20 on TRON):** send the exact amount to the wallet address on the page. See the crypto steps in section 9.
   - **Thai bank transfer:** request it by email from the payment page. We reply with a QR code.
5. Email transcriptaidev@gmail.com with your payment proof and your user name (crypto: the screenshot must show the transaction ID).
6. Our team checks the payment and activates Pro by hand. See the activation rule in section 8.

**Source:** `fe/src/data/pricing.ts`, `fe/src/data/payment.ts`, `docs/product.md` sections 6.3 and 6.4, `docs/subscription-plans.md` section 6

## 6. Error Messages and Troubleshooting

| Situation | What the customer sees | What the agent should say |
|---|---|---|
| Video has no captions | Clear error | Explain that TranscriptAI needs captions and this video has none. Audio transcription is not supported yet |
| Video has no accessible captions | Unavailable | Transcript availability depends on the source video |
| Invalid or unsupported URL | **TODO** | Ask for a YouTube video URL or video ID |
| Second request while one is processing | **TODO** | Explain the one-active-request limit |
| AI limit reached | "You have reached your AI limit of {limit} for this 24-hour period. Please try again later." | Explain that the limit is per feature, that it resets 24 hours after the first request for that feature, and what Pro gives (100 per feature) |
| Processing failed | **TODO** | **TODO** |

**Source:** `docs/product.md` section 6 (limit message), `CLAUDE.md` section 4, `fe/src/data/homepage.ts`
**TODO:** Copy the exact error text from the UI so the agent can match it.

## 7. Accounts, Privacy, and Data

- **Guest history:** Kept for 7 days of inactivity, then removed.
- **Guest identity:** A guest is a browser with a random cookie. A new browser or a cleared cookie is a new guest.
- **Registered user history:** Kept permanently.
- **Shared video metadata and English transcripts:** Stored once per video ID and reused across users.
- **Transcript versions:** Preserved.

**Source:** `docs/product.md` section 7, `docs/subscription-plans.md` section 3
**TODO:** Link the privacy policy and terms of service (`docs/privacy-policy.md`, `docs/terms-of-service.md`) on the website. The agent should point users to them rather than summarize legal text from memory.
**TODO:** Confirm how a user can delete their own history.

## 8. Pricing and Billing

- **Free:** Every new account starts on Free. Creating an account is free.
- **Pro 1-Month:** 136 THB, or 4 USDT. Lasts 31 days.
- **Pro 1-Year:** 1,000 THB, or 36 USDT (3 USDT a month, billed 36 USDT a year). Lasts 365 days.
- **What Pro adds:** structured notes, and 100 uses of each AI feature every 24 hours (Free: 30). Translation is the same for all accounts.
- **Payment:** USDT (crypto) or Thai bank transfer. Both are paid outside the website, then activated by hand by an admin. There is no online card payment yet.
- **Activation time (a target, not a guarantee):** about 5 minutes after the team checks a USDT payment, and about 2 minutes after a bank transfer is confirmed. Activation is done by hand, so it can take longer when the team is busy or outside working hours.
- **Renewal:** Pro does not renew automatically. To renew, make a new payment in the same way. The new period starts when it is approved.
- **Refunds:** No refunds once a Pro plan has been activated.
- **Wrong amount or wrong network:** Pro cannot be activated until the correct payment is received. Email support with your payment proof and user name. (Draft rule: `docs/product.md` section 6.3; confirm before saying it.)
- **Staging:** Same plan rules and limits as production. No payment.

**Source:** `docs/subscription-plans.md` sections 1, 6 and 8; `docs/product.md` sections 6.1 to 6.4; `fe/src/data/pricing.ts`; `fe/src/data/payment.ts`

## 9. Frequently Asked Questions (Current Website FAQ, Updated)

These entries replace the older website FAQ answers. The homepage FAQ on the website still needs the same updates (see the team note under section 13).

**Q: What is TranscriptAI?**
A: TranscriptAI helps you understand YouTube videos through transcripts, translations, AI summaries, key insights, and structured notes.

**Q: How do I generate a transcript?**
A: Paste a supported YouTube video URL into the input field and select Get Transcript & Summary.

**Q: Can I jump to a specific part of the video?**
A: Yes. Click a transcript timestamp to navigate to the corresponding part of the video.

**Q: Can I translate a transcript?**
A: Yes, for every account. You can translate a transcript to Burmese or English. Translation does not count toward your AI limit.

**Q: Can AI summarize a video?**
A: Yes. Guests can create 10 AI summaries per 24 hours. Free accounts can use the AI summary, key insights, and clean transcript, 30 times each per 24 hours. Pro accounts get 100 uses of each AI feature per 24 hours, and structured notes too.

**Q: Why can't I get a transcript from some videos?**
A: Some videos do not provide accessible captions or subtitles. Transcript availability depends on the source video.

**Q: How much does Pro cost, and how do I pay for it?**
A: Pro 1-Month is 136 THB or 4 USDT, for 31 days. Pro 1-Year is 1,000 THB or 36 USDT, for 365 days. Choose a plan at https://transcriptai.dev/pricing and select Request Pro. Pay with USDT (TRC20 on TRON) or by Thai bank transfer. Full steps are in section 5.7.

**Q: How long until Pro is activated?**
A: We aim to activate Pro about 5 minutes after we check a USDT payment, and about 2 minutes after a bank transfer is confirmed. These are targets, not guaranteed times.

**Q: Can I get a refund?**
A: No. We do not give refunds once a Pro plan has been activated.

**Q: Is TranscriptAI free?**
A: Yes, there is a Free plan, and creating an account is free. Pro is available for 136 THB a month or 1,000 THB a year.

### Questions to add
- [ ] Do I need an account to use it? (Answer: yes for AI features and Pro; guests can extract transcripts and translate.)
- [ ] What does a guest lose if they don't come back for 7 days?
- [ ] Can I delete my history?
- [ ] Why is the summary different from the transcript?
- [ ] Can I use it on a phone?
- [ ] What should I do if I find a wrong translation?
- [ ] Can I cancel Pro?
- [ ] **Add real customer questions from the support inbox.**

## 10. Contact and Escalation

- **Support email:** `transcriptaidev@gmail.com` (from `fe/src/data/contact.ts`, shown on the Contact page)
- **Contact page:** `/contact`
- **Payment questions** (proof of payment, wrong amount, wrong network, activation not done): email the support address with the payment screenshot and the user name. Do not promise a refund after activation, and do not promise a time beyond the targets in section 8.

**Rule for the agent:** If the answer is not in this file, say so and give the support email. Do not guess.

**TODO:** Confirm the expected response time to show customers.

## 11. Website Pages (For Routing Questions)

| Route | Purpose |
|---|---|
| `/` | Homepage with the URL input and FAQ |
| `/transcript/[videoId]` | Transcript and summary result |
| `/library` | Saved videos |
| `/pricing` | Plans and prices. Choose a plan and select Request Pro |
| `/payment?plan=monthly` | Pro 1-Month payment page (USDT, or bank transfer request). Sign-in and a profile name are required |
| `/payment?plan=yearly` | Pro 1-Year payment page (USDT, or bank transfer request). Sign-in and a profile name are required |
| `/login` | Sign in |
| `/register` | Create an account |
| `/profile` | User profile (add your name here before paying) |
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

- [x] Product scope and MVP features (`docs/product.md` section 3)
- [x] Current website FAQ (`fe/src/data/homepage.ts`)
- [x] Support contact (`fe/src/data/contact.ts`)
- [x] Retention rules (`docs/subscription-plans.md` section 1)
- [x] Known limits (`docs/product.md` sections 6 and 9)
- [x] Pricing answer approved (136 THB / 31 days; 1,000 THB / 365 days; 2026-12-15)
- [x] Payment steps (`fe/src/app/payment`, `docs/product.md` section 6.3 and 6.4)
- [x] Refund rule (no refunds after activation, 2026-12-15)
- [ ] Burmese FAQ reviewed
- [ ] Live website pages crawled and text saved
- [ ] Each how-to step tested in the product
- [ ] Exact error messages copied from the UI
- [ ] Terms of service and privacy policy linked
- [ ] Real customer questions collected from support inbox
- [ ] Reviewer sign-off on all **Verified** items

**Team note (website copy to fix before launch):** The pricing page calls the plans "Monthly" and "Yearly", and the agent says "Pro 1-Month" and "Pro 1-Year". Pick one name and use it on both. The homepage FAQ still says translation is Pro only and gives the old limits (10 and 50). Update it to match section 9.
