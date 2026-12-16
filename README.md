# Pushback

Pushback pressure-tests a pre-revenue founder's go-to-market plan. Write it in two sentences and get the pushback a sharp advisor would give you: a verdict, the riskiest assumption, three scores, three questions you can't answer yet, and one test to run this week. Then revise and re-score.

**Live:** https://pushback-mu.vercel.app (in progress; setup and architecture notes are added as the build goes).

## How this repo is organised
- `docs/`: how the product was decided, in order: `intent.md` → `spec.md` → `plan.md`, plus the example plans, the eval cases and the review notes (`grill-notes.md`).
- `app/`: the Next.js app (Vercel root directory).
- `CLAUDE.md`: the working rules for the AI coding agent used to build it.

## Run it locally
```bash
cd app
npm install
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:3000
```
Checks: `npm run build`, `npm run lint`, `npm test`, `npm run e2e`.
