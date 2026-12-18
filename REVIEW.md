# REVIEW: the build against the spec (2026-12-18)

A review of the code against `docs/spec.md` §12 (acceptance criteria), plus a security pass. "Proof" names the test or the live check.

## Acceptance criteria

| # | Criterion | Status | Proof |
|---|---|---|---|
| 1 | Phone, no account, critique in under 60 s | Met in tests; timed phone run by the founder pending | E2E at 390px; live critiques take 3–8 s |
| 2 | 3 examples never open the paywall | ✅ | `paywall.spec.ts` |
| 3 | All 5 parts, schema-checked, verdict first | ✅ | Zod schema in `ai/schema.ts`; `landing.spec.ts` |
| 4 | Re-score strip shows correct differences | ✅ | `scores.test.ts`; `landing.spec.ts` |
| 5 | One unit test per free rule; 2nd re-score → paywall, draft survives refresh | ✅ | `limits.test.ts`; `paywall.spec.ts` |
| 6 | Email code makes the anonymous user permanent, plan kept | ✅ | Live round trip with a real inbox; plan stayed on the same user id |
| 7 | Test-card payment → Pro on return; blocked re-score runs | ✅ | Live test payment: "You're Pro", export unlocked. A blocked re-score is re-run from the saved draft; a blocked export is unlocked but not auto-run (browsers block copy/new tab without a click) |
| 8 | My plans with trend lines; Markdown; print view | ✅ | `account.spec.ts`; live check |
| 9 | Portal opens; cancelling removes Pro via webhook | ✅ | Live: portal opened; cancelled in Stripe → `is_pro` off in ~1.5 s |
| 10 | Rate limits, input limits, fallback | ✅ | `rate-limit.test.ts`, `input.test.ts`, `account.spec.ts` (429 messages); fallback chain in `ai/provider.ts` |
| 11 | Every §8 event in PostHog, no plan text | ✅ (checked on the wire) | Probe with a real-browser profile: events sent, 200, payload scanned for plan text: only ids. Headless test browsers are dropped by PostHog's bot filter |
| 12 | Eval suite passes, founder signs off | ⚠️ Partly | Scores 8/10 ✅; must-catch 3–4/10 ❌ (`app/evals/results/`). See below |
| 13 | No secret in the repo; repo public | ✅ | Scan of tracked files for key patterns: none; only `.env.example` tracked |

## Security pass
- **Secrets:** only in `.env.local` (git-ignored) and Vercel. Logs carry error codes only, never plan text or tokens.
- **Data access:** RLS on every table, owner-only `select`; all writes through the service role in route handlers. `check:rls` (9 checks) passed against the real project.
- **Founder text is data:** wrapped and labelled in the prompt; never interpreted as instructions.
- **Payments:** the webhook verifies Stripe's signature (a fake one returns `bad_signature` on production); the confirm route grants Pro only for a complete, paid session whose `client_reference_id` is the caller.
- **Claim route:** moves plans only from an *anonymous* user whose token the caller holds.
- **Open redirects:** the Stripe return path accepts only `/p/<uuid>` or `/`.
- **IPs:** stored only as a salted SHA-256 hash.

## Known gaps
- **Eval catch rate (3–4/10):** the critique sometimes suggests a channel the guide warns against, or doesn't say where the buyers are; one strong plan still gets a negative verdict. Scores pass. Next: tune the guide with the founder against the misses listed in the reports.
- **Free-plan reset:** clearing cookies gives a new anonymous user and a new free plan. Rate limits keep it small; Turnstile is the next step.
- **Supabase's default email sender limits:** one code per address per minute (by design).
- **Google sign-in** was cut (spec allowed it).
