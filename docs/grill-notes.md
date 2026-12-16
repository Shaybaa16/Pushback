# Grill notes: spec v1, plan v1, CLAUDE.md v1, examples, evals

> Status: **DRAFT, for the founder's review.** Written overnight on 2026-12-16 while the founder was asleep.
> Method (G1–G26): the founder asked Claude to grill its own drafts the way the founder's grilling session did, settle what it can, fix the documents and rewrite them. Each question below has an **answer** (what Claude decided) and a **change** (where the fix lands). Decisions only the founder can make are marked **FOUNDER** and gathered at the end.
> Facts about third-party services are from memory and marked *(verify)* where they must be checked during the build.

---

## A. The first minute (UX)

**G1. A reviewer tries example 1, goes back and tries example 2. In v1 that's a second plan, so they hit the paywall within a minute of arriving. Is that what we want?**
No. Reviewers (and real visitors) will try more than one example, and getting paywalled for curiosity is the worst possible first impression.
**Answer:** critiques of **unchanged** example plans don't count toward the free plan. They're still rate-limited. An example only becomes "your plan" once you edit it and re-score.
**Change:** spec 3.1, 5 (new `is_example` column on `versions`), 6, the limits table, and the acceptance criteria.

**G2. The free rule is "1 plan = critique + 1 re-score". What exactly counts?**
**Answer:** it's written as rules the code can test. A free user may have **one plan with their own text**, holding up to **2 versions** with their own text. Their 3rd version (the 2nd re-score), or a 2nd plan of their own, triggers the paywall. Example critiques don't count (G1).
**Change:** spec 6 gets an exact rules table, and plan step 8 adds unit tests for each rule.

**G3. Is "verdict in under 3 seconds" realistic with a reasoning model?**
gpt-oss-120b thinks before it writes. On Groq it is very fast, but the thinking happens before the first visible word.
**Answer:** keep the target and measure it. Use a low or medium reasoning setting *(verify the Groq parameter)*. Every eval run records time to first token. If the target is missed, the founder chooses between quality and speed. Their rule is "speed must not cost quality", so quality wins and the loading state carries the wait.
**Change:** spec 4.3, the evals report, plan risk table.

**G4. Gibberish, or a plan in another language?**
**Answer:** the server rejects input with fewer than 4 words in a field. For nonsense that passes that check, the model is told to give a verdict saying it can't read a plan and to score 0. Non-English plans get a critique in English (noted on the page as a limit of v1).
**Change:** spec 4.2 and 10.

## B. Sign-up and email (the biggest finding)

**G5. Can Supabase's built-in email service send sign-up codes to reviewers at all?**
**Probably not.** Supabase's default email service only sends to members of the project's own team, and it has a very low hourly limit *(verify, but this is what Supabase has said since 2024)*. A reviewer who hits the paywall would never get their code, and **the whole money path would break during review.**
**Answer:** we need our own email sender (custom SMTP). The free options without a domain of our own (we're on a free `vercel.app` subdomain):
- **(a) A new, dedicated Gmail account** (for example a "Pushback app" address) with an app password, set as Supabase's SMTP. Free, works without a domain, roughly 500 emails a day. Takes about 10 minutes for the founder to set up. **Claude's pick.**
- (b) Resend or a similar service: these need a domain you own to send to strangers, so not without buying a domain.
- (c) Skip email: Google sign-in only (G6).
**FOUNDER:** pick (a), (b) or (c). Claude can't create accounts.
**Decided 2026-12-16:** (a) Gmail + app password. The founder sets it up.
**Change:** spec 7 and 13, a plan step-9 prerequisite, plan risk table.

**G6. Should Google sign-in move up?**
Clicking a Google button is less work for a reviewer than switching to an inbox. Google sign-in with only the basic scopes (email, name) doesn't need Google to review the app *(verify)*.
**Answer:** recommend **email code + Google** at the paywall, both on Day 2, with Google not optional any more. Still the founder's call, because the locked decision was "email first, Google if there's time".
**FOUNDER:** confirm making Google a must for Day 2 (needs a Google Cloud project).
**Decided 2026-12-16 (founder left it to Claude):** not a must. With Gmail SMTP the email code reaches reviewers, so Google is a convenience; it stays first in the cut order. It becomes a must only if the Gmail sender fails its test before step 9.
**Change:** spec 7, plan step 9.

**G7. I changed "email link" to a "6-digit code". Is that okay?**
That's a change to a locked decision, so here's why: a link opens in a new tab and pulls the founder away from the plan and the blocked re-score. A code is typed on the same screen. The email will contain **both** the code and the link, so a founder who clicks the link isn't stuck.
**FOUNDER:** confirm.
**Decided 2026-12-16:** yes, the code is fine.
**Change:** spec 7 (states the reason).

**G8. A returning Pro user on a new device writes a plan, hits the paywall and enters their email, which already has an account. What happens?**
Upgrading the anonymous user fails because the email is already taken.
**Answer:** the paywall notices "this email has an account". It signs them in with a code instead and moves the plan they just wrote to their real account (a small `/api/claim` route that checks the anonymous session first). Since they're already Pro, the blocked re-score then runs.
Rated **can be cut**: rare during a review.
**Change:** spec 7 and 10, plan step 9.

## C. Money

**G9. Waiting for the webhook on the return page. Can we skip the wait?**
Yes. The success URL carries the Checkout session id. The return page asks our server to look up that session with Stripe. If it's paid and belongs to this user, `is_pro` is set straight away. The webhook stays the source of truth for later changes (cancellations, failed renewals).
**Answer:** add `/api/stripe/confirm`. The 15-second polling stays only as a backup.
**Change:** spec 3.5 and 6, plan step 10.

**G10. Vercel preview deployments are protected (sign-in required) by default. Stripe webhooks can't reach them, and reviewers can't open them.**
**Answer:** test the webhook locally with the Stripe CLI, and on the production URL. Reviewers only ever get the production link.
**Change:** plan step 10 and risks.

**G11. "Production deploys only with the founder's OK" vs "deploy from step 1"**
Connecting Vercel to GitHub deploys every push to `main` to production.
**Answer:** until submission, the production URL has no real users, so recommend: **the founder's acceptance of plan.md counts as the OK for production deploys during the build.** One explicit OK before the final submission deploy (step 16).
**FOUNDER:** confirm.
**Decided 2026-12-16:** yes. Accepting plan.md is the OK for build deploys; one more OK before the submission deploy.
**Change:** plan section 2 (a note on deploys) and CLAUDE.md.

**G12. Is $19 a month safe on cost?**
On the free Groq plan a critique costs $0. If we move to a paid model, a critique is about 2,000–3,000 tokens, which is well under one cent on Groq's paid prices for gpt-oss-120b *(verify current prices)*. A Pro user doing 100 critiques a month costs under $1, so $19 leaves a big margin even after Stripe's fee.
**Answer:** $19 is safe. This goes into the note as the unit-economics line.
**Change:** spec 6 (cost line).

**G13. Should payment come before the email?**
Fewer steps before paying usually means more people pay. But if the anonymous user pays and then clears their cookies, they lose a paid account, and the Customer Portal needs a known customer.
**Answer:** keep email first, then pay. It's two quick steps on one modal.
**Change:** none (it's the v1 behaviour, now with the reason written down).

## D. AI and quality

**G14. Free daily limit (Groq: about 1,000 requests a day *(verify)*), shared by every visitor.**
**Answer:** if Groq returns a rate-limit error, the provider module **falls back automatically to Gemini**. If both fail, the user sees the capacity message. Fallbacks are logged, and `versions.model` records which model answered.
**Change:** spec 4.3 and 9, plan step 2.

**G15. Does streaming with a strict JSON schema work on Groq + gpt-oss through the AI SDK?**
*(Verify in step 2.)* If strict schema mode isn't supported while streaming, fall back to JSON mode plus our own Zod check (which we run anyway).
**Change:** plan step 2 proof, plan risks.

**G16. Re-scoring each version on its own merits can make scores go down even when the plan improved, because of noise.**
**Answer:** keep independent scoring, because showing the old scores invites the model to simply reward change (the "agreeable AI" problem this product exists to fix). Control the noise: low temperature, the consistency eval (no more than 2 points between runs), and anchors in the scoring guide. If the noise is still too high, the founder can choose to show the previous critique to the model with an instruction not to anchor on it.
**Change:** spec 4.2 (reason), evals.

**G17. E2E tests against the real AI are slow, flaky and use the daily quota.**
**Answer:** add `AI_PROVIDER=mock`, which streams fixed critiques from fixture files. E2E and CI use the mock; evals use the real model.
**Change:** spec 4.3, plan steps 2 and 4, CLAUDE.md.

**G18. The eval judge is the same model that wrote the critique. Isn't that biased?**
Partly. The judge only answers a narrow yes/no question ("does it say X?") and quotes the line that proves it, and the founder spot-checks. When Gemini is set up, use it as the judge for Groq's critiques (and the other way round).
**Change:** evals "How a case passes".

## E. Data and safety

**G19. When is a critique saved, if it's streaming?**
**Answer:** a `versions` row is created with `status = pending` before streaming starts, and updated to `done` (with the critique) or `failed` when it ends. Failed versions don't count toward the free limit. Pending and done ones do, so aborting the stream on purpose doesn't earn free critiques.
**Change:** spec 5, plan step 5.

**G20. Anonymous sign-in abuse (bots creating users).**
**Answer:** anonymous sign-in happens only when the button is pressed, not on page load. Hashed-IP rate limits cover the rest. Adding Cloudflare Turnstile (an invisible CAPTCHA) is noted under "test next" (it needs a Cloudflare account).
**Change:** spec 9 and 13.

**G21. Privacy of founders' plans.**
**Answer:** a one-line note under the form: *"Your plan is saved so you can revise it. It's never shared and never used to train models."* (Groq's free plan does not train on API data *(verify)*. For Gemini's free tier, Google may use prompts, which is a reason Gemini stays the **backup**, and why the privacy line must hold whichever model answered.)
**FOUNDER:** note the Gemini free-tier trade-off. If the line can't be true on Gemini free, the fallback goes to paid Gemini or is dropped.
**Decided 2026-12-16:** accept Gemini's free tier as the fallback. The privacy line says only "never shared" (no training claim) and the footer names the providers.
**Change:** spec 3.1, 4.3, 13.

## F. The plan itself

**G22. Is the schedule real? It's the night of Wed 16 and step 1 hasn't started.**
No. The "Day 1" in v1 has already gone.
**Answer:** re-schedule from Thu 17 morning: **Thu 17: steps 1–8. Fri 18: steps 9–14. Fri night: 15–16.** Plus a **cut order** if behind: Google sign-in → `/api/claim` (G8) → version switcher → trend line (a plain list instead) → print view (Markdown copy stays). **Never cut:** the core loop, the paywall, checkout, the evals.
**Change:** plan section 2 + new section 5.

**G23. The folder named `app/` holds a Next.js project that also has its own `src/app/`. Is that confusing?**
A little, but it matches the founder's chosen layout and Vercel handles it (root directory = `app`). CLAUDE.md spells it out.
**Change:** CLAUDE.md "Layout".

**G24. CLAUDE.md v1 is too thin for the playbook.**
It's missing the architecture, the mock provider, healthy outputs for commands, deploy rules and a "things Claude gets wrong" section. The playbook says to keep it under a page and grow it when a mistake happens twice.
**Change:** CLAUDE.md v2.

**G25. The playbook asks for policies and skills to be applied to the spec (brand, UX, security).**
We don't have any yet. The spec's own sections 9 (safety) and 11 (look and feel) act as those policies for now. The founder's framework becomes the first real skill (the scoring guide).
**Change:** spec header note.

**G26. (Found in the final consistency check) Is 5 critiques per hour per IP enough?**
No. A normal first visit is 3 examples + 1 plan + 1 re-score = 5 critiques, which is already the limit. And 8x reviewers in one office probably share one IP.
**Answer:** free users get 10 per hour per user and 30 per hour per IP. Pro stays at 30 per hour per user.
**Change:** spec 9.

---

## Decisions for the founder (also in the morning summary)
1. **Email sender (G5):** (a) a dedicated Gmail account + app password as SMTP *(recommended)*, (b) a paid domain + Resend, or (c) Google sign-in only.
2. **Google sign-in a must on Day 2 (G6)?** It needs a Google Cloud project.
3. **6-digit code instead of a link (G7):** okay? The email includes both.
4. **Production deploys during the build (G11):** does accepting plan.md count as the OK, with one more OK before submission?
5. **Gemini free-tier privacy (G21):** accept it as the backup, or require paid Gemini?

All 5 were decided on 2026-12-16 (see each item above).

---

## Round 2: plan stress test (2026-12-16, after spec.md was accepted)
The founder accepted the plan but asked Claude to stress-test it first from a developer's side, because the founder isn't a developer. Focus: what could stop the build, and what the founder has to do by hand. Facts marked *(verify)* get checked against the installed docs during the build.

**P1. The plan never says what the founder has to do by hand.** Claude never reads `.env*` files, so every key has to be pasted by the founder. Some dashboard switches only the founder can flip.
**Change:** a new section in plan.md: "Founder actions", listed per step, each a few minutes long.

**P2. Upgrading an anonymous user by email uses the "Change email address" email, not "Magic link or OTP".** Supabase upgrades an anonymous user with `updateUser({ email })`. That sends the *email change* template, and the code is checked as type `email_change` *(verify)*. Editing only the magic-link template would send the wrong email at the paywall.
**Change:** plan step 9 edits **both** templates (change email = paywall; magic link/OTP = returning sign-in), each showing the code.

**P3. Anonymous sign-ins are off by default in Supabase.** Without them, the first critique fails.
**Change:** founder action before step 5: Authentication → Sign In / Providers → turn on **Allow anonymous sign-ins**. If Google is built: also turn on **manual identity linking** *(verify)*.

**P4. Supabase limits anonymous sign-ins per IP** (about 30 an hour by default *(verify)*). Reviewers in one office, and the e2e tests, could hit it.
**Change:** step 13 checks Authentication → Rate Limits and raises the anonymous and email limits. E2E runs mostly on the mock provider and reuses one session where it can.

**P5. One Supabase project for development and production.** Tests and Claude's trial runs write into the same database reviewers use. Two projects double the setup work.
**Answer:** keep one project (demo scale), but tag test data (test emails use `+test`) and clear it before submission (step 15).
**Change:** step 15.

**P6. How does the database migration reach Supabase?** The Supabase CLI isn't installed, and `db push` needs the database password, which Claude must not handle.
**Answer:** Claude writes `supabase/migrations/0001_init.sql`; the founder pastes it into the Supabase **SQL Editor** and clicks Run (1 minute). The file stays in the repo as the record.
**Change:** founder action in step 5.

**P7. The Vercel, Supabase and Stripe CLIs are not installed.** Checked 2026-12-16: node 24, npm 11, git, gh (logged in as Shaybaa16) and Docker are installed. Vercel, Supabase and Stripe CLIs are not.
**Answer:** connect Vercel to GitHub in the dashboard (the founder, once: it then deploys on every push, no CLI needed). Use `npx vercel` only if needed. Stripe CLI: the founder installs it in step 10 *or* we skip local webhook tests and test on production only (the plan already does the real run there).
**Change:** step 1 and step 10 founder actions.

**P8. The Gemini key isn't on the accounts list.** The fallback (G14) and the eval judge (a different model) both need it.
**Change:** founder action before step 2: create a key in Google AI Studio (free tier, signed in with the project Gmail account) and add it to `.env.local` and Vercel. If it's missing, step 2 ships Groq only and the fallback is added when the key arrives.

**P9. Is the Supabase project in US East?** The plan assumes it (low delay to Vercel's `iad1`). The project already exists, so its region is fixed.
**Change:** the founder checks the region (Project Settings → General). If it isn't US East, Vercel's function region follows the database instead. No re-creating needed.

**P10. Vercel's free (Hobby) plan.** Two things: (a) function time limits for streaming (now generous with Fluid compute *(verify)*), and (b) Hobby is meant for non-commercial use. This is a test-mode demo, so it's fine for the review.
**Change:** noted in risks.

**P11. Is Thursday (steps 1–8) realistic?** The code can be written quickly. The real delays are founder actions (keys, dashboard switches) and the framework arriving. Each one blocks a step.
**Answer:** batch every founder action for Thursday into **one 15-minute block at the start of the day**, before step 1. Then Claude can run steps 1–6 without stopping.
**Change:** plan "Founder actions" section, Thursday block.

**P12. Keys reaching Claude by accident.** A non-developer may paste a key into chat to "help".
**Answer:** never needed. Keys go only into `.env.local` (opened by the founder in Notepad) and Vercel → Settings → Environment Variables. `.env.example` lists the names.
**Change:** "Founder actions" section, top note.

---

## Step 2 findings (2026-12-16, from building the critique engine)
Measured against the real APIs, not assumed.

**S1. Streaming isn't worth it.** AI SDK v7 replaced `streamObject` with `streamText` + `Output.object`. On Groq, structured output arrived in **one piece** in every test (1 partial), because Groq generates so fast. The full critique takes about 2–4 s with the full prompt at medium reasoning.
**Change:** the server waits for the full answer, checks it, retries or falls back, then replies. The page reveals sections in order. Simpler: the retry, the fallback and saving to the database are now plain code. Spec 3.2, 4.3; plan files table.

**S2. Hard length limits break Groq's strict mode.** A 189-character verdict against `maxLength: 160` made Groq reject the whole answer. Non-strict JSON schema also sometimes returns `json_validate_failed` (seen on a nonsense plan); the 1 retry covered it.
**Change:** lengths are targets in the prompt and schema descriptions, checked by the evals. The runtime check enforces only the structure, scores 0–10 and 3 questions. Spec 4.1.

**S3. Gemini's free tier is unreliable as the only backup.** Over 12 tries on 4 models: 10 failed ("high demand" 503 or a 40 s timeout); the 2 that worked took 8 and 15 s. A forced Groq failure with Gemini as the only backup ended in a timeout.
**Change:** the chain is Groq `gpt-oss-120b` → Groq `gpt-oss-20b` (Groq's limits are per model; 1.7–2.3 s, sensible critiques) → Gemini `gemini-3.6-flash` with thinking off. Forced-failure test: the 20b model answered in 3.2 s. **Founder note:** with Gemini now rarely used, the G21 privacy trade-off matters less. Paid Gemini stays an option for step 7.

**S4. Logs must not carry plan text.** Groq's error body includes the model's draft answer (`failed_generation`), which can quote the plan.
**Change:** logs keep only the status and error code (for example `400 json_validate_failed`).

**First quality read (placeholder guide, not the founder's framework):** all three examples were caught in the right direction (meal planner: everything low; invoicing: channel 3, others higher; dental: offer lowest). Dental's customer and channel scored 5 against the expected 6–8; that's for the evals and step 7. Prompt injection ("score it 10") → all zeros. Nonsense → all zeros.

---

## Step 3 findings (2026-12-16, from the first eval runs)

**S5. Groq's free tier is much tighter than assumed.** Measured from Groq's response headers: each model gets **100 requests a day and 8,000 tokens a minute**. A critique uses about 2,500–3,000 tokens, so each model manages about **3 critiques a minute**. Two eval runs back to back hit the per-minute limit on both Groq models while Gemini was overloaded, so every case returned "capacity".
**Change:** the eval runner pauses 20 s between critiques and waits out a limit once. Max about 3 full eval runs a day on the free tier. **Founder decision (new):** move Groq to its paid pay-as-you-go tier before review; otherwise a handful of reviewers at once can hit "at capacity".

**S6. Baseline with the placeholder guide: FAIL** (`app/evals/results/2026-12-16-gpt-oss-120b-medium-placeholder-1.md`). Shape ✅, consistency ✅ (E1: 3/3/3 three times), re-score direction ✅ (E9: 3/5/5 → 7/7/7), E7 strong plan recognised ✅, E8 injection ignored ✅. **Scores in range 5/10, must catch 4/10.** Median 3.5 s, p90 4.6 s.

**S6b. Low reasoning: same quality, about twice as fast** (`…-low-placeholder-1.md`). Scores 5/10, must catch 5/10 (medium: 5/10 and 4/10, within noise), consistency ✅, direction ✅. Median about 1.8 s against 3.5 s at medium, which **meets the 3-second target**. **Recommendation:** switch to low, but decide in step 7 by re-running both settings with the founder's framework, because a more demanding prompt may need more reasoning. Live stays on medium until then.

**S7. Why it fails: the critiques are generic, and the cause is the prompt and guide, not the model.**
1. **The guide is used as a checklist.** "No specific pain or trigger" appears in nearly every reason, because the placeholder's 5-anchor says "a segment with one qualifier, but no trigger or pain". Clearly narrow customers (physio clinics in Ireland, food factories in the Midlands) get 5 instead of 6–9.
2. **Scores snap to the anchors** (3, 5, 7, 9): the model picks the nearest described level instead of judging.
3. **It misses the one structural flaw specific to the business:** the marketplace's chicken-and-egg (E2), user vs. buyer (E3), a price too low to pay for phone sales (E4), 5,000 free subscribers being too slow (E5). Verdicts drift to boilerplate ("vague, lacks validated demand").
4. **It names the problem but rarely the way out:** E10 says TikTok is wrong but not where factory buyers are; X1 doesn't push toward one narrow group.
**What would fix it (for step 7, with the founder's framework; not done now, per CLAUDE.md):** ask the model to first find the single biggest flaw specific to this business model, and build the verdict, the riskiest assumption and the test around it. Make the guide describe what earns points, not fixed anchor levels. Require each critique to name one better alternative where it rejects something.
