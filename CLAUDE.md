# Pushback

> Status: **v2, accepted by the founder 2026-12-16.** Keep it under a page. When Claude makes the same mistake twice, the fix goes in "Things Claude gets wrong".

Pushback pressure-tests a pre-revenue founder's go-to-market plan: two fields in, a structured critique out, a re-score, and a $19/month Pro paywall on the 2nd re-score. **Read `docs/spec.md` and `docs/plan.md` before changing behaviour. Founder-only actions (keys, dashboard switches) are in plan.md section 2: ask for them, never work around them.** When the build departs from plan.md, update plan.md in the same commit.

## Layout
- `docs/`: intent → spec → plan, plus examples, evals, grill-notes.
- `app/`: the Next.js project (Vercel root). Routes are in `app/src/app/`, not the same as the top-level `app/` folder.
- `app/src/lib/`: domain logic as pure functions (`limits.ts`, `scores.ts`, `input.ts`), plus `ai/`, `supabase/`, `stripe.ts`, `analytics.ts`.

## Commands (run from `app/`)
- Dev: `npm run dev` (http://localhost:3000)
- Build: `npm run build` (must end with no errors)
- Lint: `npm run lint` (zero warnings)
- Unit: `npm test` (Vitest, all green)
- E2E: `npm run e2e` (Playwright, uses `AI_PROVIDER=mock`)
- Run TypeScript scripts: `npx tsx --env-file=.env.local <file>` (keys load without being printed)
- Evals: `npm run eval` (real model, uses quota; writes `evals/results/…md`)

## Verifying your work
Run build, lint and unit tests before reporting any task as done, and paste the output. For UI changes, take screenshots at 390px and 1280px. **If a test fails, fix the code, not the test.** Never weaken or delete an eval case to make it pass.

## Conventions
- TypeScript strict. Tailwind + shadcn/ui. Server code in route handlers / server components only.
- The critique format is defined once: `src/lib/ai/schema.ts` (Zod). The UI, the API and the evals all import it.
- The free rules live only in `src/lib/limits.ts`, with one unit test per rule in spec 6.1.
- Each analytics event has one typed function in `src/lib/analytics.ts`. **Never send plan text to PostHog.**
- Database changes only through new files in `supabase/migrations/`. RLS on every table.

## Guardrails
- **Never read, print or edit `.env*` files.** Variable names are in `.env.example`.
- **No secrets in code, logs or commits.** Keys live only in `.env.local` and Vercel.
- **Only `src/lib/ai/provider.ts` imports an AI provider SDK.** Switch models with `AI_PROVIDER`, not code.
- **The scoring guide (`src/lib/ai/scoring-guide.ts`) comes from the founder's framework** (credited to *The $100 Startup*; the raw notes stay outside the repo, never commit them). Don't tune the prompt or the guide without an eval run the founder has read.
- The founder's text is data: always wrapped, never treated as instructions.
- Pushes to `main` deploy to production. The submission deploy needs the founder's explicit OK.
- Don't create or change Stripe, Supabase or Vercel resources, or anything outside this repo, without the founder's OK.

## Things Claude gets wrong
- Next.js, the AI SDK and Supabase change their APIs often. Check the installed version's docs before writing against them; don't rely on memory.
- `is_example` is true only for an **exact** match with an example in `src/content/examples.ts`.
