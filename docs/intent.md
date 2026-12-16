# Intent: Pushback

> Status: **ACCEPTED by the founder on 2026-12-16.** Once accepted, this document is the input to `docs/spec.md`.
> Owner: the founder. Drafted by Claude on 2026-12-16 from the discovery session and the locked decisions.

## 1. The problem

First-time founders now ask AI how to get their first customers. What comes back is usually not useful:

- **Generic.** It returns a playbook that tries to cover every channel instead of choosing one.
- **Agreeable.** It goes along with the founder's plan instead of challenging it.
- **Missing context.** It answers the question as asked, without questioning the assumption behind it.
- **A plan, not a test.** It hands over a strategy document, when what a pre-revenue founder needs is to find out this week whether the plan holds up.

As a result, founders spend weeks or months building toward a go-to-market plan nobody has pressure-tested. Until now, the only way to get that pushback was an experienced advisor, who is expensive and hard to reach.

## 2. Who it's for

**First-time solo founders with no revenue yet**, who already have an idea of what they're selling and a rough plan for finding their first customers. They are also already using AI for advice.

Not for (for now): founders who already have revenue, teams, agencies, or people who want AI to write their strategy for them.

## 3. Why now

- A wave of first-time founders is building products with AI tools, so building is quick and cheap. Distribution has become the hard part.
- The same founders use general AI chat for go-to-market advice, and the advice it gives agrees with them and is generic (see section 1).
- Fast, capable models make a structured critique possible in seconds, at almost no cost per use. That makes an advisor-style critique affordable at the price of a subscription.

## 4. What we're building (the bet)

**Pushback is the opposite of a strategy generator.** The founder writes their plan first, in two sentences. Pushback replies the way a sharp advisor would in office hours: blunt but respectful, specific, and short.

The bet: **a founder who gets their plan critiqued, revises it and sees the score go up will pay to keep sharpening it.**

The core loop:
1. Write the plan in two fields: *what you sell and to whom*, and *how you'll get your first 10 customers*.
2. Get a structured critique: a verdict, the riskiest assumption, three 0–10 scores (ideal customer, channel, offer), three questions the founder can't answer yet, and one test to run this week.
3. Revise and re-score, and watch the scores change (for example 3 → 7).
4. To keep going after that, upgrade to Pro.

## 5. Outcomes we want

### For the user
- **Value in the first minute, with no instructions and no account.** Someone who lands on the page understands what it does and reads their first critique within 60 seconds.
- **The critique feels sharp, not generic.** A founder (or an 8x reviewer who knows go-to-market well) reads it and thinks "fair point, I hadn't thought of that."
- **Revising makes the plan visibly better.** The score change shows progress.

### For the business
- **It's obvious how it makes money.** The paywall comes at a natural moment (the second re-score), shows what Pro unlocks and why it's worth paying for, and leads to a working checkout in test mode.
- **The funnel can be measured** from landing on the page through activation (first critique viewed) and the paywall to checkout completed.

### For this take-home (deadline Sat 19 Dec, 01:29)
- A live link that reviewers can try themselves, a public repo with the full document chain (intent → spec → plan → code), a 5–10 minute Loom, and a note in the founder's own words.

## 6. How we'll know it worked

| Signal | Target (proposed, for the founder to confirm) | How it's measured |
|---|---|---|
| Time to first critique | Under 60 seconds for a new visitor | Timed run-through as a new user, and PostHog `landing_viewed` → `critique_viewed` |
| Critique quality | Passes on most of the 8–10 founder test plans, judged against the founder's framework | Eval suite, re-run after every change to the prompt or model |
| Activation | Visitors who request a critique go on to view it | PostHog `critique_requested` → `critique_viewed` |
| Revision | Activated users submit a revised plan | PostHog `revision_submitted` |
| Money path | The checkout works from start to finish in test mode | Stripe test card → webhook → Pro unlocked → back on the blocked re-score |

These targets are for the take-home demo. Real conversion rates can only be set once real users arrive.

## 7. What it's not (non-goals)

- **Not a strategy writer.** It never writes the plan for the founder.
- **Not an open chat.** A structured critique gives value faster than a back-and-forth conversation does.
- **No real market data** (competitor or channel research) in this version.
- **No mobile app, teams, sharing or integrations** in this version.
- **No annual pricing, credit packs or lifetime deal.** One subscription keeps the decision simple.

## 8. Constraints

- **Time:** about 72 hours from 2026-12-16. Fewer features, done well.
- **Cost:** a free AI tier to start (Groq, gpt-oss-120b), with the provider swappable. **Speed must not cost quality.** If the free model isn't good enough, we move to a better model.
- **Quality depends on the founder's framework**, which is due by midday Thu 17 Dec. Until then, the app uses a placeholder scoring guide that can be swapped out.
- **Security:** keys only in `.env.local` and Vercel environment variables. The repo is public from the first commit.
- **Abuse:** with no account needed before the paywall, critiques need per-IP rate limits and a cap on input length.

## 9. Open questions

1. Are the proposed targets in section 6 the right ones, or does the founder want different ones?
2. What does the founder's framework score against? This decides whether the three scores (ideal customer, channel, offer) stay as they are.
3. Is $19/month final, or will the price be checked again once the cost per critique is known?

## 10. What comes next

When the founder accepts this document → Claude drafts `docs/spec.md` (requirements and UX, with concerns flagged) → `docs/plan.md` and `CLAUDE.md` → code.
