import { FlaskConical } from "lucide-react";
import type { ReactNode } from "react";
import { SCORE_LABELS } from "@/components/score-card";
import { ScoreRing } from "@/components/score-ring";
import { scoreBand } from "@/lib/scores";
import { cn } from "@/lib/utils";

/**
 * A static preview of the output on the landing page: the "AI meal planner" example plan,
 * marked up the way a reviewer would, with a margin note and a score for each weak spot.
 * Illustrative copy, not live model output (the section says "sample").
 */

const NOTES = [
  {
    key: "icp",
    score: 2,
    note: "A wish, not a customer you can find. Pick one group that feels this pain every week.",
  },
  {
    key: "offer",
    score: 5,
    note: "The fridge-to-menu idea is concrete, but there's no price or reason to switch today.",
  },
  {
    key: "channel",
    score: 3,
    note: "Four channels at once means none gets enough effort. Start with one route to named buyers.",
  },
] as const;

const CHIP = {
  low: "border-red-400/25 bg-red-400/10 text-red-300",
  mid: "border-amber-400/25 bg-amber-400/10 text-amber-200",
  high: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
} as const;

function Marker({ n }: { n: number }) {
  return (
    <span className="mx-0.5 inline-flex size-5 shrink-0 -translate-y-px items-center justify-center rounded-full bg-primary align-middle text-[11px] font-bold text-primary-foreground tabular-nums">
      {n}
    </span>
  );
}

function Mark({ n, children }: { n: number; children: ReactNode }) {
  return (
    <>
      <mark className="rounded-[3px] bg-primary/20 box-decoration-clone px-0.5 text-foreground">{children}</mark>
      <Marker n={n} />
    </>
  );
}

export function SampleCritique() {
  const total = NOTES.reduce((sum, n) => sum + n.score, 0);
  return (
    <figure className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
        {/* The plan, as the founder wrote it, with the weak spots marked. */}
        <div className="flex flex-col gap-6 rounded-2xl border bg-card p-6 sm:p-8">
          <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">The plan, as written</p>
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold">What are you selling, and to whom?</p>
            <p className="text-lg leading-relaxed text-muted-foreground">
              <Mark n={2}>An AI meal-planning app that builds a weekly menu</Mark> and grocery list from what&apos;s in
              your fridge. It&apos;s for <Mark n={1}>anyone who wants to eat healthier</Mark> and waste less food.
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold">How will you get your first 10 customers?</p>
            <p className="text-lg leading-relaxed text-muted-foreground">
              <Mark n={3}>
                Post short videos on TikTok and Instagram, run some Facebook ads, reach out to fitness influencers, and
                launch on Product Hunt.
              </Mark>
            </p>
          </div>
        </div>

        {/* The margin notes. */}
        <ol className="flex flex-col gap-3" aria-label="Notes on the plan">
          {NOTES.map((n, i) => (
            <li key={n.key} className="flex flex-1 gap-3 rounded-2xl border bg-card/60 p-5">
              <Marker n={i + 1} />
              <div className="flex flex-col gap-1.5">
                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                  {SCORE_LABELS[n.key]}
                  <span className={cn("rounded-md border px-1.5 py-px text-xs tabular-nums", CHIP[scoreBand(n.score)])}>
                    <span className="font-bold">{n.score}</span>/10
                  </span>
                </p>
                <p className="text-[15px] leading-relaxed text-muted-foreground">{n.note}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      {/* The verdict and the test, as the critique ends. */}
      <div className="grid gap-6 rounded-2xl border bg-card p-6 sm:p-8 lg:grid-cols-[auto_1fr_1fr] lg:items-center lg:gap-10">
        <ScoreRing total={total} size={72} />
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">Verdict</p>
          <p className="text-lg leading-snug font-bold tracking-tight text-balance">
            A real product aimed at nobody in particular, pushed through four channels at once.
          </p>
        </div>
        <div className="flex flex-col gap-1.5 border-t pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
          <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            <FlaskConical className="size-3.5" aria-hidden />
            Your test this week
          </p>
          <p className="text-[15px] leading-relaxed">
            Pick one group (parents of under-5s) and have 10 conversations about how they plan meals.
          </p>
        </div>
      </div>
    </figure>
  );
}
