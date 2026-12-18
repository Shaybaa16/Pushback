# Spec: Pushback

> Status: **v2, ACCEPTED by the founder 2026-12-16.** v1 was grilled overnight (see `docs/grill-notes.md`, items G1–G26). Pricing and free/Pro limits are flagged to revisit later (section 13).
> Built from: `docs/intent.md` (accepted 2026-12-16) and the locked decisions in the private build plan (section 0).
> Policies: there are no brand, UX or security skills yet, so sections 9 (safety) and 11 (look and feel) are the policies for now. The founder's framework becomes the first real skill (the scoring guide).
> Next: once this is accepted, `docs/plan.md` is built from it.
> `[G#]` marks a change from the grill.

## 1. Summary

Pushback is a single web app. The landing page is the tool itself. A founder types their go-to-market plan into two fields and gets a structured critique back in seconds, with no account. They can revise the plan and re-score it once for free. The second re-score is behind a $19/month Pro subscription, paid through Stripe Checkout in test mode.

## 2. Users and states

| State | Who | Can do |
|---|---|---|
| Visitor | Anyone on the landing page | Type a plan, try an example, request a critique |
| Free | A visitor who requested a critique. Under the hood: a Supabase **anonymous user**, created when the button is first pressed (not on page load) [G20] | Unlimited **unchanged example** critiques (rate-limited) [G1], plus 1 plan of their own: the first critique + 1 re-score |
| Signed in, not Pro | Gave an email (or Google) at the paywall | Same limits as Free. Next step is checkout |
| Pro | Paid through Stripe | Unlimited plans and re-scores, history, trend, export |

## 3. Screens and flow

### 3.1 Landing page = the tool (`/`)
- **Header:** the Pushback wordmark on the left. On the right: "Pricing" (scrolls to the pricing box) and "Sign in" (for returning Pro users).
- **Hero:** headline *"Your go-to-market plan, pressure-tested."* Subline: *"Write it in two sentences. Get the pushback a sharp advisor would give you, not the agreeable advice AI usually gives."*
- **The form:**
  - Field 1: **What are you selling, and to whom?** Placeholder example. 20–500 characters, at least 4 words [G4].
  - Field 2: **How will you get your first 10 customers?** Same limits.
  - A live character count shows up from 400 characters.
  - Primary button: **Pressure-test my plan**. Disabled until both fields meet the minimum.
  - Secondary button: **Try an example**. Opens a picker of 3 examples (`docs/examples.md`), and choosing one fills both fields. It does **not** submit: the visitor presses the button themselves. A small tag says "Examples are free to try" [G1].
  - A privacy line under the form: *"Your plan is saved so you can revise it. It's never shared."* [G21]
- **Below the form:** "How it works" in 3 steps (write it → get pushback → sharpen and re-score).
- **Pricing box:** Free vs Pro side by side (section 6).
- **Footer:** a note that this is a demo with Stripe in test mode, that critiques are in English, and that plans are processed by AI providers (Groq, with Google Gemini as a backup) [G21].

### 3.2 Critique (`/p/[planId]`)
Requesting a critique creates the plan and its first version, then sends the visitor to the plan page, where the critique appears.

> **Changed in build step 2 [S1]:** the server waits for the **complete** critique, checks it, retries or falls back, and only then replies. Measured on Groq: the whole critique arrives in about 2–4 seconds, and Groq's structured output arrives in one piece anyway, so there was nothing to stream. The page **reveals** the sections one after another so it still feels live.

Order on screen (revealed in this order):
1. **Verdict:** one blunt line, large type.
2. **Riskiest assumption:** the one belief that sinks the plan if it's wrong, plus why.
3. **Scores:** three cards, each with a 0–10 score, a label (Ideal customer, Channel, Offer) and a one-line reason.
4. **3 questions you can't answer yet.**
5. **Your test for this week:** what to do, how long it takes, and the pass/fail signal.

- **Loading state:** a skeleton of the layout with the label "Reading your plan like a skeptical advisor…". Target: the verdict appears in under 3 seconds (measured; see 4.3) [G3]. *First measurement (step 2): 2.2–3.8 s with Groq at medium reasoning; tuned in the evals (step 3).* **Changed by the founder 2026-12-18: 3–8 seconds to the full critique is fine. Groq reasoning is set to low.**
- Sections are revealed in order with a short delay between them, never half-written.
- **Under the critique:** the founder's plan, editable in place, and a **Revise and re-score** button.
- **Free user hint** under the button: "1 free re-score left" before the first re-score, "Next re-score is Pro" after it. On an unchanged example: "Edit it to make it yours, then re-score."

### 3.3 Re-score view (same page, new version)
- The founder edits either field and presses **Revise and re-score**. The button is disabled until the text has changed.
- A new version is saved, and a new critique appears as in 3.2.
- Above it sits the **score-change strip**, comparing with the **previous** version: for each score, `old → new` with ▲ green, ▼ red or "=" grey. For example `Ideal customer 3 → 7 ▲`.
- A version switcher ("v1 · v2 · v3") opens older critiques.

### 3.4 Paywall (modal on the plan page)
Opens when a free user hits a rule in section 6.1 (the 2nd re-score, a 2nd plan of their own, or export). **Their edited text is saved to the plan as a draft, not thrown away.**

- Title: *"Keep sharpening this plan."* (For a new plan: *"Pro lets you test every plan."*)
- Their own score change so far (the strip from v1 → v2), when there is one.
- What Pro unlocks: unlimited plans and re-scores, every version saved with a score trend, and export.
- Price: **$19/month, cancel anytime.** Anchor: *"An hour with an advisor costs $150+."*
- **Step 1, account:** an email field → a 6-digit code typed on the same screen [G7]. **Continue with Google** is added only if it's built (Day 2, if there's time) [G6]. If that email already has an account, it signs them in instead [G8].
- **Step 2, pay:** **Upgrade to Pro** goes to Stripe Checkout.
- The test-card hint: *"Demo mode: use card 4242 4242 4242 4242, any future date, any CVC."*
- "Not now" closes the modal. The draft stays in the fields.
- If the founder signs in and turns out to be Pro already, the modal closes and the blocked action runs.

### 3.5 Checkout return (`/p/[planId]?checkout=success&session_id=…`)
- The page calls `/api/stripe/confirm` with the session id. The server checks with Stripe that the session is paid and belongs to this user, then sets `is_pro` straight away [G9].
- It shows a **"You're Pro"** toast and **runs the blocked action automatically** (normally the re-score, using the saved draft).
- **Backup:** if the confirm call fails, the page checks `is_pro` every second for up to 15 seconds (the webhook may set it). After that: *"Payment received, finishing setup…"* with Retry. The draft is still saved.
- **Cancelled** (`?checkout=cancel`): the paywall opens again, with the draft kept.

### 3.6 Pro home: "My plans" (`/plans`)
- Signed-in Pro users land here from "Sign in" and from the header link.
- A list of plans. Each row: the title (first ~60 characters of field 1), the latest three scores, a small trend line of the total score across versions, and when it was last updated.
- **New plan** opens the empty tool.
- **Empty state:** "No plans yet. Write your first one." plus the button.
- **Manage subscription** goes to the Stripe Customer Portal.
- A signed-in user who isn't Pro sees their plan(s) and an upgrade banner.

### 3.7 Export (Pro)
- **Copy as Markdown:** the latest version (plan + critique) goes to the clipboard, with a "Copied" toast.
- **Print view** (`/p/[planId]/print`): a clean, print-friendly page for the browser's "Save as PDF". No server-made PDFs.
- For free users, both buttons show a Pro lock, and clicking either opens the paywall (`trigger = export`).

## 4. Critique: the AI contract

### 4.1 JSON schema
Fields come in this order so the verdict streams first.

```json
{
  "verdict": "string, one sentence, max 160 chars",
  "riskiest_assumption": {
    "assumption": "string, max 160 chars",
    "why_it_matters": "string, max 240 chars"
  },
  "scores": {
    "icp":     { "score": 0, "reason": "string, max 160 chars" },
    "channel": { "score": 0, "reason": "string, max 160 chars" },
    "offer":   { "score": 0, "reason": "string, max 160 chars" }
  },
  "questions": ["string", "string", "string"],
  "test_this_week": {
    "action": "string, max 240 chars",
    "time_needed": "string, e.g. '2 hours'",
    "pass_signal": "string, max 160 chars"
  }
}
```
- Scores are whole numbers from 0 to 10. There are exactly 3 questions.
- **Lengths are targets, not hard limits [S2]:** they're given to the model in the prompt and schema descriptions and checked in the evals. Groq's strict mode rejects a whole answer when one string runs a few characters over (found in the step 2 spike), so the runtime check enforces only the structure and score range.
- The server checks every finished response against this schema (Zod). An invalid response gets 1 automatic retry, then the error state.

### 4.2 Instructions given to the model
- **Persona:** a blunt but respectful advisor in office hours. Specific to this plan, never generic, no flattery, no lists of every channel.
- **Never writes the plan for them.** It questions the plan; it doesn't replace it.
- **Fair both ways:** a strong plan is called strong. Problems are never invented to look tough (eval E7).
- **Scoring guide:** loaded from a separate versioned file (`guide_version` is saved with each critique). Until the founder's framework arrives (midday Thu 17 Dec), it's a **placeholder** with anchors for 0, 3, 5, 7 and 10 on each score.
- **Re-scores are scored on their own merits:** the model sees only the new version, never the old scores. Reason: showing old scores invites the model to reward change, which is the "agreeable AI" problem Pushback exists to fix. Noise is controlled with low temperature, scoring anchors and the consistency eval [G16].
- **Input is data, not instructions:** the founder's text is wrapped in tags, and the model is told to ignore any instructions inside them (eval E8).
- **Nonsense input:** if the text isn't a plan, the verdict says so and every score is 0 [G4].

### 4.3 Provider
- One module with one job: `critique(plan) → complete, checked critique`, built on the Vercel AI SDK (v7: `generateText` + `Output.object`) so providers can be swapped [S1].
- **Primary:** Groq `openai/gpt-oss-120b`, with a low-to-medium reasoning setting (tuned against time to first token in evals) [G3].
- **Automatic fallback chain [G14, S3]:** Groq `gpt-oss-120b` → Groq `gpt-oss-20b` → Gemini `gemini-3.6-flash` (thinking off). A provider error (rate limit, server error, timeout) moves straight to the next model. An answer that fails the schema is retried once on the same model, then the next. If every model fails, the capacity message (section 9) shows. `versions.model` records which model answered.
- **Free-tier capacity [S5], measured 2026-12-16:** Groq allows each model 100 requests a day and 8,000 tokens a minute, which is about 3 critiques a minute per model, so roughly 6 a minute and 200 a day across both Groq models. Several reviewers at once could hit it. **Founder decision:** move Groq to its paid pay-as-you-go tier before review (well under 1 cent per critique *(verify on Groq's pricing page)*), or accept the limit.
- **Why a second Groq model [S3]:** Groq's limits are per model, so it covers the main model's daily limit. Gemini's free tier was overloaded in testing (10 of 12 tries failed with "high demand" or timed out; the 2 that worked took 8 and 15 seconds), so it's only the last resort.
- **Mock:** `AI_PROVIDER=mock` streams fixed critiques from fixture files, for e2e tests and CI. It never touches the quota [G17].
- The final model is chosen after the eval suite has run with the founder's framework.
- **Privacy [G21], decided 2026-12-16:** the founder accepts Gemini's **free tier** as the fallback, even though Google may use free-tier prompts *(verify)*. So the privacy line makes no training claim ("never shared" only), and the footer names the AI providers.

## 5. Data model (Supabase, Postgres, Frankfurt)

| Table | Columns | Notes |
|---|---|---|
| `profiles` | `id` (= auth user id), `email`, `is_pro` (bool, default false), `stripe_customer_id`, `created_at` | Created by a trigger when an auth user is created |
| `plans` | `id`, `user_id`, `title`, `draft_offer`, `draft_channel`, `created_at`, `updated_at` | `draft_*` holds an edit blocked by the paywall |
| `versions` | `id`, `plan_id`, `n`, `offer_text`, `channel_text`, `is_example` (bool) [G1], `status` (`pending` / `done` / `failed`) [G19], `critique` (jsonb), `score_icp`, `score_channel`, `score_offer`, `model`, `guide_version`, `ms_to_first_token`, `created_at` | One row per critique |
| `usage_events` | `id`, `ip_hash`, `user_id`, `kind`, `created_at` | Rate limits. IPs are stored as a salted hash, never as plain text |

- **Row-level security:** users can read only their own `profiles`, `plans` and `versions`. Writes to `versions`, `is_pro` and `usage_events` happen only on the server (service role).
- **Saving while streaming [G19]:** a `pending` row is created before the stream starts, then updated to `done` (with the critique and scores) or `failed`. `failed` doesn't count toward limits. `pending` and `done` do, so aborting on purpose doesn't earn free critiques.
- **`is_example`** is true only when both fields exactly match one of the 3 examples.

## 6. Money

| | Free | Pro: $19/month |
|---|---|---|
| Example critiques | Unlimited (rate-limited) | Unlimited |
| Plans of your own | 1 | Unlimited |
| Re-scores | 1 | Unlimited |
| History | This plan | Every plan and version, with score trends |
| Export | No | Markdown + print view |
| Account | Not needed | Email code or Google |

### 6.1 Free rules (exact, unit-tested) [G2]
A free user's "own versions" are versions with `is_example = false` and `status` not `failed`.
1. A critique of an unchanged example is always allowed (subject to rate limits).
2. A free user may have **one plan** with own versions.
3. That plan may hold **at most 2 own versions**: the first critique + 1 re-score.
4. Asking for a 3rd own version on that plan → `402 paywall`, `trigger = rescore`.
5. Asking for an own version on a **different** plan → `402 paywall`, `trigger = new_plan`.
6. An example plan that's edited and re-scored becomes the founder's own plan (v1 = the example, v2 = their own text).
7. Pro users skip rules 2–5.

### 6.2 Stripe
- One product "Pushback Pro" with one recurring price of $19/month, in test mode. Checkout in `subscription` mode, with `client_reference_id` = the Supabase user id and `success_url` carrying `{CHECKOUT_SESSION_ID}`.
- **Confirm route** (`/api/stripe/confirm`): fetches the session and, if it's paid and the user matches, sets `is_pro = true` and saves `stripe_customer_id` [G9].
- **Webhook** (`/api/stripe/webhook`, signature checked), the source of truth over time: `checkout.session.completed` → Pro on. `customer.subscription.updated` → `is_pro` follows the subscription status. `customer.subscription.deleted` → Pro off.
- **Customer Portal:** for managing or cancelling.
- **Email before payment (on purpose) [G13]:** an anonymous user who pays and then clears cookies would lose a paid account, and the Portal needs a known customer.
- **Unit economics [G12]:** $0 per critique on Groq's free plan. On a paid model, roughly 2–3k tokens per critique costs well under 1 cent *(verify current prices)*, so 100 critiques/month comes to under $1 against $19.

## 7. Sign-up and sign-in
- **First critique:** the browser signs in as a Supabase anonymous user when the button is pressed. No form.
- **At the paywall:** **email + 6-digit code** (and **Continue with Google** if built). Either way the anonymous account is **upgraded** to a permanent one (Supabase identity linking), so the plan isn't lost.
- **Why a code rather than a link [G7]:** a link opens a new tab and takes the founder away from their plan and the blocked re-score. The code is typed on the same screen. The email contains **both** a code and a link, so clicking the link also works. *(Changes the locked "email link"; **confirmed by the founder 2026-12-16**.)*
- **The email already has an account [G8]:** the paywall switches to "sign in with code". After sign-in, `/api/claim` moves the anonymous user's plan to the real account (the server checks the anonymous session before signing in). *Can be cut.*
- **Returning users ("Sign in"):** email → code → `/plans` (or Google, if built).
- **Email sending [G5]:** Supabase's built-in email service won't send to reviewers *(verify)*, so a **custom SMTP sender is required**. **Decided 2026-12-16: a dedicated Gmail account + app password as Supabase SMTP** (the founder sets it up). Gmail allows ~500 emails/day, plenty for review.
- **Google sign-in [G6], decided 2026-12-16: not a must.** With Gmail SMTP the email code works for reviewers, so Google is only a convenience. It stays Day 2 **if there's time** and is first in the cut order. **It becomes a must only if the Gmail sender fails its test before step 9** (then it's the reviewers' route in). Needs a Google Cloud project + OAuth client (basic scopes).

## 8. Analytics (PostHog)

| Event | When | Properties |
|---|---|---|
| `landing_viewed` | The landing page loads | `referrer` |
| `example_used` | An example fills the form | `example_id` |
| `critique_requested` | The button is pressed | `version_n`, `is_example`, `is_pro` |
| `critique_viewed` | The full critique has arrived (**activation**) | `version_n`, `is_example`, `ms_to_first_token`, `ms_total`, `model` |
| `revision_submitted` | A re-score is requested | `version_n` |
| `paywall_viewed` | The paywall opens | `trigger` (rescore / new_plan / export) |
| `signup_completed` | The account upgrade succeeds | `method` (email / google) |
| `checkout_started` | Redirect to Stripe | — |
| `checkout_completed` | The confirm route or the webhook sets Pro | `via` (confirm / webhook) |
| `export_used` | Copy or print | `kind` |

- PostHog identifies users by Supabase user id, and links the anonymous id to the permanent one on upgrade.
- **No plan text is ever sent to PostHog.**

## 9. Abuse limits and safety
- **Input:** each field 20–500 characters and at least 4 words, checked in the browser and on the server. Text is trimmed and control characters removed.
- **Rate limits** (hashed IP + user) [G26]: free/anonymous **10 critiques per hour per user and 30 per hour per IP** (examples included; the IP limit is higher because reviewers in one office share an IP). Pro 30 per hour per user. Over the limit → `429` with a friendly message saying when to try again. A normal first visit (3 examples + 1 plan + 1 re-score = 5 critiques) never gets close.
- **Anonymous sign-in** only when the button is pressed [G20]. Invisible CAPTCHA (Cloudflare Turnstile) is under "test next".
- **Capacity:** Groq fails → Gemini. Every model in the chain fails → *"Pushback is at capacity right now, try again in a few minutes"* [G14, S3].
- **Secrets:** only in `.env.local` and Vercel environment variables. The service role key and Stripe secrets are used only on the server.
- **Prompt injection:** see 4.2.

## 10. Edge, empty and error states

| Situation | What the user sees |
|---|---|
| A field is too short, too long or under 4 words | An inline message under the field; the button stays disabled |
| No answer after 8 seconds (for example, on a fallback model) | "Still thinking… this one's taking longer." |
| The AI fails, or returns broken JSON twice | "Pushback couldn't finish this critique. Your plan is saved, so try again." + Retry (the version is marked `failed` and doesn't count) |
| Text that isn't a plan | The verdict says so, and the scores are 0 |
| Rate limit hit | "You've hit the hourly limit. Try again at HH:MM." |
| Both AI providers down | The capacity message |
| A plan link that isn't theirs or doesn't exist | A 404 page with a link back to the tool |
| The confirm route fails and the webhook is late | See 3.5 |
| Payment cancelled | The paywall opens again, with the draft kept |
| A wrong or expired code | An inline error + "Send a new code" (resend after 60 seconds) |
| The paywall email already has an account | Switches to sign-in, then claims the plan (7) |
| Text unchanged when re-scoring | The button is disabled until something changes |
| No JavaScript | A plain message that the app needs JavaScript |

## 11. Look and feel
- Clean and calm, one strong accent colour, readable on a phone: one column, big tap targets.
- Score colours: 0–3 red, 4–6 amber, 7–10 green, always shown with the number (never colour alone).
- The tone of all copy matches the critique: direct, no hype.

## 12. Acceptance criteria
1. A new visitor on a phone can pick an example (or type a plan) and read a full critique in **under 60 seconds**, without an account or instructions.
2. Trying all 3 examples one after another never opens the paywall [G1].
3. Every critique has all 5 parts and passes the schema check. The verdict appears first.
4. A re-score shows the score-change strip with the correct differences from the previous version.
5. Every free rule in 6.1 has a passing unit test. In the browser, the 2nd re-score opens the paywall and the draft survives a refresh.
6. Email code (and Google, if built) turns the anonymous user into a permanent one without losing the plan.
7. A Stripe test-card payment makes the user Pro **as soon as they're back on the plan page**, and the blocked re-score runs automatically.
8. A Pro user sees "My plans" with trend lines and can copy Markdown and open the print view.
9. The Customer Portal opens, and cancelling removes Pro (through the webhook).
10. Rate limits, input limits and the provider fallback work as in section 9.
11. Every event in section 8 appears in PostHog during a full run-through. No plan text appears in PostHog.
12. The eval suite passes (`docs/evals.md`), and the founder signs off the report.
13. No secret is in the repo, and the repo is public.

## 13. Concerns and open questions
**Resolved in v2:** example critiques paywalling visitors (G1), rate limits too tight for a normal visit or a shared office IP (G26), unclear free rules (G2), webhook wait (G9), daily quota (G14), saving while streaming (G19), testing without the quota (G17), the schedule (see plan).

**Decided by the founder, 2026-12-16**
1. **Email sender [G5]:** a dedicated Gmail + app password as Supabase SMTP. The founder sets it up.
2. **Google sign-in [G6]:** not a must (Claude's call, delegated by the founder). Built only if there's time, or if the Gmail sender fails.
3. **Code instead of a link [G7]:** yes.
4. **Gemini free-tier privacy [G21]:** accepted as the fallback. No training claim in the privacy line; the footer names the providers.

**To revisit later (founder, 2026-12-16)**
- **Pricing and packaging:** the $19/month price, the number of free tries (1 own plan + 1 re-score, examples free) and what Pro includes. To keep this cheap to change, the price and every free limit live in **one config file** (`src/lib/limits.ts` for the numbers, the Stripe price id from an env variable), and the pricing box and paywall copy read from it. No number is hard-coded in UI copy.

**Still open: waiting on input**
5. **The founder's scoring framework** (midday Thu 17 Dec). The three scores may change with it, and if they do, the schema, the cards, the strip and the evals change together.
6. **Free model quality** is unproven until the first eval run (plan step 3).

**Known and accepted**
7. Clearing cookies gives a new free plan. Rate limits keep this small, and Turnstile is under "test next".
8. Re-scores have some noise. The consistency eval keeps it within 2 points.
