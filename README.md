# Pushback

Pushback pressure-tests a pre-revenue founder's go-to-market plan. Write it in two sentences and get the pushback a sharp advisor would give you: a verdict, the riskiest assumption, three scores, three questions you can't answer yet, and one test to run this week. Then revise, re-score, and see which scores moved.

**Live:** https://pushback-mu.vercel.app (Stripe in test mode: pay with `4242 4242 4242 4242`, any future date, any CVC).

## What it does
- **No sign-up to start.** The first click creates an anonymous Supabase user; the plan is saved to it.
- **Structured critique** (verdict, riskiest assumption, 3 scores 0–10 with reasons, 3 questions, a test for this week), scored against a guide built from the founder's own framework (credited to *The $100 Startup*).
- **Revise and re-score** with a version switcher and a "change since vN" strip per score.
- **Free rules:** example critiques are always free; one plan of your own with one free re-score. The 2nd re-score, a 2nd plan or export opens the paywall, and the blocked edit is kept as a draft.
- **Paywall:** email + 6-digit code (the anonymous user becomes permanent, so the plan stays theirs), then Stripe Checkout ($19/month). Back from Stripe, a confirm route switches Pro on at once; the webhook keeps it in step over time.
- **Pro:** unlimited plans and re-scores, My plans with a score trend line, Copy as Markdown, a print view, Manage subscription (Stripe portal).
- **Guards:** input limits, rate limits (10/h free, 30/h Pro, 30/h per salted IP hash), a model fallback chain, honest error states.

## Architecture
| Part | Choice | Why |
|---|---|---|
| App | Next.js 16 (App Router, Partial Prerender) on Vercel (`fra1`) | Static shell loads instantly; per-user data streams in |
| AI | Vercel AI SDK v7, Groq `gpt-oss-120b` → `gpt-oss-20b` → Gemini Flash | Fast and free tier; a provider error moves to the next model; one Zod schema (`src/lib/ai/schema.ts`) for the API, UI and evals |
| Data + auth | Supabase (Frankfurt): anonymous users, email OTP, RLS on every table | Free-to-paid without losing the plan; owner-only reads |
| Payments | Stripe Checkout + confirm route + signed webhook + portal | Pro at once on return, correct over time |
| Analytics | PostHog (EU), typed events only | No plan text ever sent; autocapture and recording off |

Domain rules are pure functions with unit tests: `limits.ts` (free rules, rate limits), `scores.ts`, `billing.ts`, `input.ts`, `export.ts`.

## Quality
- **Unit:** Vitest, 49 tests (one per free rule in the spec).
- **E2E:** Playwright at 1280px and 390px, mock AI, real Supabase: 32 tests (examples, re-score, paywall, export lock, My plans, rate-limit and sign-in-cap messages).
- **Evals:** `npm run eval` runs real models on the cases in `docs/evals.md` with a judge from a different model; reports in `app/evals/results/`.
- **Live checks:** a real email-code round trip and a full test-mode payment (checkout → Pro → portal → cancel → webhook switches Pro off).

## How this repo is organised
- `docs/`: `intent.md` → `spec.md` → `plan.md`, plus examples, evals, review notes, email templates.
- `app/`: the Next.js app (Vercel root). `app/supabase/migrations/` is the schema; `app/supabase/hosted-auth/` the Auth settings pushed to the hosted project.
- `CLAUDE.md`: the working rules for the AI coding agent used to build it. `REVIEW.md`: a review of the code against the spec.

## Run it locally
```bash
cd app
npm install
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:3000
```
Checks: `npm run build`, `npm run lint`, `npm test`, `npm run e2e` (uses `AI_PROVIDER=mock`).

## What's next
- Raise catch quality in the evals (the critique sometimes misses where the buyers actually are).
- Turnstile on the first critique, to stop cookie-clearing for extra free plans.
- Google sign-in; custom SMTP domain for the code emails.
