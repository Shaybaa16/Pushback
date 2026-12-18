# Plan: Pushback v1 (from intent.md 2026-12-16 and spec.md v2)

> Status: **v3, accepted by the founder 2026-12-16**, after a developer-side stress test (`docs/grill-notes.md`, P1–P12). v1 was grilled overnight (G1–G26).
> `[P#]` marks a change from the stress test.
> When the build departs from this plan, this file is updated in the same commit (Playbook, Stage 3).
> `[G#]` marks a change from the grill.

## 0. Repo layout
```
Pushback/                  git repo → github.com/Shaybaa16/Pushback (public)
├── CLAUDE.md              how to work in this repo (read first)
├── README.md              setup, architecture, decisions
├── docs/                  intent → spec → plan, examples, evals, grill-notes, later REVIEW.md
└── app/                   the Next.js project. Vercel root directory = app
    ├── src/app/           routes (Next.js App Router). Not the same as the top-level app/ folder
    ├── src/components/
    ├── src/lib/           domain logic (pure functions, unit-tested)
    ├── src/content/       the examples
    ├── supabase/migrations/
    ├── evals/             cases, runner, results
    └── tests/             unit (Vitest) + e2e (Playwright)
```

## 1. Files that change (all new)
| Path (under `app/`) | What it is | Spec |
|---|---|---|
| `src/app/page.tsx` | Landing page = the tool | 3.1 |
| `src/app/p/[planId]/page.tsx` | Critique, re-score, paywall, checkout return | 3.2–3.5 |
| `src/app/p/[planId]/print/page.tsx` | Print view | 3.7 |
| `src/app/plans/page.tsx` | "My plans" | 3.6 |
| `src/app/signin/page.tsx` | Returning users: Google or email code | 7 |
| `src/app/api/critique/route.ts` | Checks limits, creates a `pending` version, streams, saves `done`/`failed` | 4, 5, 6.1, 9 |
| `src/app/api/claim/route.ts` | Moves an anonymous plan to an existing account [G8] (*can be cut*) | 7 |
| `src/app/api/stripe/checkout/route.ts` | Starts Checkout | 6.2 |
| `src/app/api/stripe/confirm/route.ts` | Checks the session with Stripe → Pro straight away [G9] | 3.5, 6.2 |
| `src/app/api/stripe/webhook/route.ts` | Webhook → `is_pro` over time | 6.2 |
| `src/app/api/stripe/portal/route.ts` | Customer Portal link | 6.2 |
| `src/components/*` | PlanForm, ExamplePicker, CritiqueView, ScoreCard, ScoreDeltaStrip, VersionSwitcher, PaywallModal, CodeInput, PricingBox, TrendLine, PlanList | 3 |
| `src/lib/ai/provider.ts` | The model chain (Groq 120b → Groq 20b → Gemini), plus `mock`, chosen by `AI_PROVIDER` [G14, G17, S3] | 4.3 |
| `src/lib/ai/critique.ts` | Runs the model chain: full answer, schema check, 1 retry, fallback [S1, S3] | 4.2, 4.3 |
| `src/lib/ai/schema.ts` | Zod schema, the single definition of the critique | 4.1 |
| `src/lib/ai/scoring-guide.ts` | The scoring guide, versioned. **Placeholder** until the founder's framework arrives. A `.ts` string, not `.md`, so it's bundled on Vercel without file reads | 4.2 |
| `src/lib/ai/prompt.ts` | The system prompt + the wrapped founder text | 4.2 |
| `src/lib/ai/fixtures/*.json` | Mock critiques for e2e [G17] | 4.3 |
| `src/lib/limits.ts` | The free rules from spec 6.1 + rate limits, as pure functions | 6.1, 9 |
| `src/lib/input.ts` | Input checks (length, word count, cleaning), shared by the browser and the server | 9 |
| `src/lib/scores.ts` | Score deltas + trend | 3.3, 3.6 |
| `src/lib/supabase/{client,server,admin}.ts` | Supabase clients | 5 |
| `src/lib/stripe.ts` | Stripe client + helpers | 6.2 |
| `src/lib/analytics.ts` | PostHog: one typed function per event | 8 |
| `src/content/examples.ts` | The 3 examples (`docs/examples.md`) + the exact-match check for `is_example` | 3.1, 5 |
| `supabase/migrations/0001_init.sql` | Tables, profile trigger, RLS | 5 |
| `evals/cases.json`, `evals/run.ts`, `evals/results/` | The eval suite | `docs/evals.md` |
| `tests/unit/*.test.ts` | schema, limits, input, scores, examples | — |
| `tests/e2e/*.spec.ts` | Core loop, paywall, examples-don't-paywall (mock provider) | 12 |
| `.env.example` | Variable names only, no values | — |

**Stack:** Next.js 16 (App Router) + TypeScript, Tailwind + shadcn/ui, the Vercel AI SDK v7 (`generateText` + `Output.object`, Groq + Google providers) [S1], Supabase (`@supabase/ssr`), Stripe, PostHog, Zod, Vitest, Playwright. Supabase is in **Frankfurt (`eu-central-1`)**, so Vercel functions run in **`fra1`** (`app/vercel.json`) [P9].

**Deploys [G11]:** Vercel deploys every push to `main` to production. **The founder's acceptance of this plan counts as the OK for production deploys during the build** (the URL has no real users yet). One more explicit OK is needed before the submission deploy (step 16). *(Confirmed by the founder 2026-12-16.)*

## 2. Founder actions [P1]
Claude never reads `.env*` files or handles keys, so these are done by the founder. Each takes a few minutes. **Never paste a key into chat:** keys go only into `app/.env.local` (opened in Notepad) and Vercel → Settings → Environment Variables. `.env.example` lists the names.

**Thursday, one 15-minute block before step 1 [P11]:**
1. Supabase → Project Settings → General: check the **region** [P9]. Tell Claude the region. *(Done 2026-12-16: Frankfurt, eu-central-1.)*
2. Supabase → Authentication → Sign In / Providers: turn on **Allow anonymous sign-ins** [P3].
3. Google AI Studio (signed in with the project Gmail account): create a **Gemini API key** [P8].
4. Have ready: the Supabase URL + anon (publishable) key + service role key, the Groq key, the Gemini key. They go into `.env.local` once step 1 has made the file from `.env.example`.

**By step:**
| Step | Founder action |
|---|---|
| 1 | Vercel → Add New Project → import `Shaybaa16/Pushback`, root directory `app` (once; afterwards every push deploys) [P7]. Copy `.env.example` → `.env.local` and fill it in. Add the same values in Vercel |
| 5 | Paste `supabase/migrations/0001_init.sql` into Supabase → SQL Editor → Run [P6] |
| 9 | Paste the two email templates Claude writes (Change email address + Magic link or OTP) [P2] |
| 10 | Stripe (sandbox): copy the secret key into `.env.local` + Vercel; create the webhook endpoint on the production URL and copy its signing secret. Optional: install the Stripe CLI for local webhook tests [P7] |
| 12 | PostHog: copy the project key + host into `.env.local` + Vercel |
| 13 | Supabase → Authentication → Rate Limits: set the values Claude proposes [P4] |
| 16 | Give the OK for the submission deploy, record the Loom, write the note |

## 3. Order of work
Every step ends with: its proof passing, `npm run build && npm run lint && npm test` green, a commit, and a deploy.
Schedule re-planned from Thu 17 morning [G22].

### Thu 17: the core loop live, plus quality
1. **Scaffold + live URL.** `create-next-app` in `app/` (TypeScript, Tailwind, ESLint, `src/`), shadcn/ui, Vitest, Playwright. `.gitignore` with `.env*` **before the first commit**. `.env.example`. `git init`, first commit, push, Vercel project (root `app`, region `fra1`).
   *Proof:* build + lint pass. The production URL shows the placeholder page.
2. **Critique engine, no UI.** `schema.ts`, `input.ts`, `provider.ts` (Groq, Gemini, mock), `critique.ts`, the placeholder `scoring-guide.ts`, and `/api/critique` without a database.
   *Done 2026-12-16; see "Step 2 findings" in grill-notes (S1–S4).* *Proof:* unit tests for the schema and input. `curl` returns a real critique that passes the schema. **Check:** streaming with a strict schema works on Groq + gpt-oss through the AI SDK; if not, use JSON mode + Zod [G15]. Measure time to first token at each reasoning setting [G3]. Force a Groq error → Gemini answers [G14].
3. **Evals.** `evals/cases.json` from `docs/evals.md`, `npm run eval` (shape + score ranges + judge + consistency + re-score direction + time to first token).
   *Proof:* a report in `evals/results/`. **The founder reads this first report.** The founder leads quality from here.
   *Done 2026-12-16: baseline FAIL with the placeholder guide (see grill-notes S5–S7). No prompt or guide tuning before the founder has read it.*
4. **Landing page + critique view.** PlanForm, ExamplePicker, CritiqueView, ScoreCard, streaming render (each section shows only when complete), loading/slow/error states.
   *Proof:* Playwright (mock): example → submit → the verdict shows → all 5 parts show. Screenshots at 390px and 1280px.
   *Done 2026-12-18.* No database yet, so the critique shows on the landing page itself, with the plan editable under it; step 5 moves it to `/p/[planId]`. The price and free limits are read from `src/lib/limits.ts` (rules added in step 8). "Sign in" is left out of the header until step 9, so it doesn't lead to a 404.
5. **Supabase.** Migration, anonymous sign-in on button press, saving plans and versions (`pending` → `done`/`failed`) [G19], `/p/[planId]` loading from the database, `is_example` [G1].
   *Proof:* a refresh keeps the critique. RLS test: user B gets nothing for user A's plan. A failed critique leaves a `failed` row.
   *Built 2026-12-18, waiting on the founder to run the migration.* Notes: Next 16 calls middleware "proxy" (`src/proxy.ts` refreshes the session cookie). The plan page streams the plan behind a `<Suspense>` skeleton (Next 16 requires cookie reads inside Suspense or a blocking route). The RLS test is `npm run check:rls` (real project; makes 2 anonymous users and deletes them). A version stuck in `pending` for 60 s (closed tab) shows Retry. The migration grants table access explicitly, because newer Supabase projects don't expose new tables to the API by default.
6. **Re-score + score-change strip + version switcher.** `scores.ts`.
   *Proof:* unit tests for deltas and trends. Playwright (mock): v1 → edit → v2 shows the right strip.
   *Done 2026-12-18.* The strip compares each finished critique with the one before it; the switcher lists finished critiques only (failed tries are skipped).
7. **The founder's framework → scoring guide.** Swap the placeholder, re-run the evals, compare with step 3, choose the model (Groq / Gemini / paid). *Waits on the framework; if it's late, do step 8 first.*
   *Proof:* the eval suite passes and **the founder signs the report off**.
   *2026-12-18:* framework received and approved as guide `framework-1` (own words, credited to *The $100 Startup*; raw notes kept outside the repo). Founder decisions: Groq reasoning **low**; speed target **3–8 s** to the full critique. First run with it: FAIL, but better on every check (scores 7/10 vs 5/10, catch 5/10 vs 4/10, median 1.9 s): `evals/results/2026-12-18-gpt-oss-120b-low-framework-1.md`.
   *2026-12-18, later:* framework-2 (pain rule, any 0–10, "how this plan breaks") and framework-3 (strong plans stay strong, direct outreach ≠ cold, broad groups stay low). framework-3: **scores 8/10 (pass)**, catch 3/10 on low, 4/10 on medium. Most judging fell to gpt-oss-20b (Gemini overloaded), on low reasoning, and it made clear errors (E9v2), so judges now always reason at medium. Real gaps left: the test often repeats the broken channel; E7's verdict is still negative. Waits for the founder to read the reports (and for the Groq daily quota).
8. **Free rules + paywall.** `limits.ts` (spec 6.1 rules 1–7), `402` from the API, PaywallModal (with the account and pay steps stubbed), the draft saved to `plans.draft_*`.
   *Proof:* one unit test per rule. Playwright: all 3 examples → no paywall [G1]. 2nd re-score → paywall, and the draft survives a refresh.
   *Done 2026-12-18 (local).* `checkFreeRules` + 9 unit tests; the API returns `402 {trigger}` and saves the blocked edit to `plans.draft_*` (cleared by the next version); PaywallModal with the account and pay steps as placeholders for steps 9–10; e2e: 3 examples → no paywall, 2nd re-score → paywall + draft survives a refresh, 2nd own plan → `new_plan` paywall. All 16 e2e pass.

### Fri 18: accounts + money + polish
9. **Sign-up.** *Before this step:* the founder sets up the email sender (Gmail + app password as Supabase SMTP, G5), and Claude sends a test code to a non-team inbox. If that test fails, Google sign-in becomes a must and the founder creates a Google Cloud OAuth client (G6). Then: email code. **Two templates** [P2]: the paywall upgrade uses `updateUser({ email })`, which sends the **Change email address** email (verified as type `email_change`, *verify*); returning sign-in uses **Magic link or OTP**. Both show the 6-digit code + a link. Google (*only if there's time or the Gmail test failed*), upgrading the anonymous user, `/signin`, and `/api/claim` (*can be cut*) [G8].
   *Proof:* a real inbox run: the plan survives the upgrade. Google run. The existing-email path signs in and claims the plan.
   *Code done 2026-12-18 (local), waiting on the founder's email setup:* `lib/auth.ts` (upgrade with `updateUser({email})` → `email_change` code; `email_exists` → sign-in code + `/api/claim` with the old anonymous token, checked server-side), `EmailCodeForm` (email → code on one screen, resend after 60 s), `/signin` → `/plans`, header "Sign in" / "My plans". Templates to paste: `docs/email-templates.md`. Google sign-in cut. The real email round trip is untested until the sender is set up.
10. **Stripe.** Product + price (test mode), Checkout, `/api/stripe/confirm` [G9], the webhook, the return page (confirm → toast → auto re-score, polling as a backup), the Customer Portal.
   *Proof:* `stripe listen` + `stripe trigger` locally. A full test-card run **on the production URL** (previews are protected, so Stripe can't reach them) [G10]. Without the Stripe CLI, the local webhook test is skipped and production covers it [P7]. Cancel in the Portal → Pro removed.
   *Code done 2026-12-18 (local), waiting on test keys:* `/api/stripe/checkout` (email first, `client_reference_id`, returns to the plan), `/confirm` (G9, `sessionGrantsPro` unit-tested), `/webhook` (signature checked; completed / updated / deleted), `/portal`. The return page: confirm → "You're Pro" toast → re-runs the blocked action (re-score, new plan or export), polling `is_pro` for 15 s as a backup, "finishing setup" + Retry; cancel → paywall again. Without keys, Upgrade says payments aren't on yet.
11. **Pro: My plans, trend line, export.**
   *Proof:* Playwright (mock) on a seeded Pro user. Screenshots.
   *Done 2026-12-18 (local):* `/plans` (scores with colour dots + numbers, sparkline of the total, "v3 · 2 h ago", empty state, Manage subscription, upgrade banner, sign out); Copy as Markdown (`lib/export.ts`, unit-tested) with a toast; `/p/[id]/print` (Pro only). Free users see locked buttons → paywall `export`. E2E: locked export, My plans row + trend, print gate.
12. **PostHog events** (spec 8), identity linking on upgrade.
   *Proof:* a full run-through shows every event in PostHog's live view, and no plan text.
   *Done 2026-12-18 (local), waiting on the key:* every event typed in `lib/analytics.ts`, no free-text properties; autocapture and session recording off; `identify` on sign-up. A no-op without `NEXT_PUBLIC_POSTHOG_KEY`.
13. **Rate limits + capacity message.**
   *Proof:* unit tests + a scripted burst returns `429`. Supabase's own anonymous-sign-in and email rate limits checked and raised [P4].
   *Done 2026-12-18 (local):* `checkRateLimit` in `limits.ts` (6 unit tests: 10/h free, 30/h Pro, 30/h IP, window, retry time), counted in `usage_events` with a salted IP hash; 429 + `retry-after`; off in mock mode so test runs can't lock anyone out. E2E: the 429 message shows the time. The real burst test waits for `IP_HASH_SALT` in Vercel.
14. **Polish:** mobile, copy, every state in spec 10, accessibility basics (labels, focus, contrast, scores never shown by colour alone).
   *Proof:* screenshots of every state. A timed new-user run on a phone under 60 seconds.

### Fri night: review + submit
15. **REVIEW.md, a review of the code against spec + plan, a security pass, and the README** (setup, architecture, the decisions and why, what's next).
   *Proof:* findings fixed or noted. Test data (`+test` emails, Claude's trial plans) cleared from the shared Supabase project [P5]. `git grep` finds no keys. A fresh clone builds using `.env.example` names only.
16. **Submission deploy** with the founder's explicit OK. The founder records the Loom and writes the note.

## 4. Risks
| Risk | Effect | What we do |
|---|---|---|
| Free model too weak | Generic critiques, which defeats the product | Evals in step 3, model choice in step 7. Paid model if needed (the founder decides) |
| Supabase's built-in email won't send to reviewers [G5] | The money path breaks during review | A custom SMTP sender before step 9 (founder), and Google sign-in as a second route |
| The founder's framework is late | Step 7 slips | Step 8 moves ahead. The swap is one file + an eval run |
| Strict-schema streaming not supported [G15] | **Happened** (S1, S2) | Full answers, non-strict JSON schema + Zod check + 1 retry |
| Gemini free tier overloaded [S3] | The last fallback often fails | A second Groq model before Gemini; paid Gemini is an option in step 7 |
| **Groq free-tier limits [S5]:** 100 requests/day and 8,000 tokens/min per model (about 3 critiques a minute) | Reviewers trying it together get "at capacity"; eval runs eat the daily quota | **Founder decision:** Groq paid tier before review (cents a day). The eval runner paces itself; max ~3 full runs a day on free |
| Reasoning delay before the first token [G3] | The verdict misses the 3-second target | Tune the reasoning setting. Quality wins over speed (the founder's rule) |
| Groq daily limit [G14] | The app breaks while reviewers try it | Automatic Gemini fallback, then the capacity message |
| Previews are protected [G10] | Stripe can't reach the webhook on previews | Test locally with the CLI and on production |
| E2E uses up the quota [G17] | Flaky tests, quota gone | The mock provider for e2e and CI |
| Scores noisy across re-scores [G16] | The strip shows misleading ▼ | Low temperature, scoring anchors, the consistency eval |
| Behind schedule | Not everything ships | The cut order (section 6) |
| A founder action is late [P11] | The step waits | Thursday's actions in one block before step 1; Claude moves to a step that doesn't need it |
| Supabase limits anonymous sign-ins per IP [P4] | Reviewers in one office, or e2e runs, get blocked | Raise the limit in step 13; e2e mostly on the mock |
| One Supabase project for dev and prod [P5] | Test data mixed with real | Tag test data, clear it in step 15 |
| Vercel Hobby plan [P10] | Meant for non-commercial use; time limits on functions | Fine for a test-mode demo; streaming checked in step 2 |

## 5. Not doing (and why)
- No server-made PDFs (cost and time). Print view instead.
- No coach-style chat. A structured critique gives value faster.
- No Turnstile CAPTCHA. Under "test next" (needs a Cloudflare account).
- No real market data, teams, mobile app or integrations (intent non-goals).

## 6. Cut order if behind [G22]
Cut from the top first:
1. `/api/claim` (the existing-email edge case)
2. Google sign-in (only if the email sender works)
3. The version switcher (the strip stays)
4. The trend line (a plain list instead)
5. The print view (Copy as Markdown stays)

**Never cut:** the core loop, the free rules + paywall, Stripe checkout + confirm + webhook, the evals, the no-secrets check.
