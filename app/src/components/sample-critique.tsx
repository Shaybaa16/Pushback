import { FlaskConical, TriangleAlert } from "lucide-react";
import { SCORE_LABELS } from "@/components/score-card";
import { ScoreRing } from "@/components/score-ring";
import { SCORE_KEYS, scoreBand } from "@/lib/scores";
import { cn } from "@/lib/utils";

const SAMPLE = {
  plan: "An AI meal planner for anyone who wants to eat healthier, $9/month.",
  verdict: "A real product aimed at nobody in particular, pushed through four channels at once.",
  risk: "That 'anyone who wants to eat healthier' will notice and pay for one more food app.",
  scores: { icp: 2, channel: 3, offer: 5 },
  test: "Pick one group (parents of under-5s) and have 10 conversations about how they plan meals.",
};

const CHIP = {
  low: "border-red-400/25 bg-red-400/10 text-red-300",
  mid: "border-amber-400/25 bg-amber-400/10 text-amber-200",
  high: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
} as const;

/** A static preview of the output on the landing page, so visitors see what they'll get. */
export function SampleCritique() {
  const s = SAMPLE.scores;
  return (
    <figure className="overflow-hidden rounded-2xl border bg-card shadow-[0_12px_32px_-16px_rgb(0_0_0/0.6)]">
      <div className="flex items-center gap-2 border-b bg-muted/60 px-5 py-3 text-xs text-muted-foreground">
        <span className="rounded-full bg-card px-2 py-0.5 font-medium text-foreground ring-1 ring-border">Sample</span>
        <span className="truncate">&ldquo;{SAMPLE.plan}&rdquo;</span>
      </div>
      <div className="flex flex-col gap-5 p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <p className="text-xl leading-snug font-bold tracking-tight text-balance">{SAMPLE.verdict}</p>
          <ScoreRing total={s.icp + s.channel + s.offer} size={72} />
        </div>
        <div className="flex gap-2 rounded-xl bg-accent-soft/70 p-3 text-sm">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <p>
            <span className="font-semibold">Riskiest assumption: </span>
            {SAMPLE.risk}
          </p>
        </div>
        <ul className="flex flex-wrap gap-2" aria-label="Scores">
          {SCORE_KEYS.map((k) => (
            <li key={k} className={cn("rounded-lg border px-2.5 py-1 text-sm", CHIP[scoreBand(s[k])])}>
              {SCORE_LABELS[k]} <span className="font-bold tabular-nums">{s[k]}</span>
              <span className="text-xs opacity-70">/10</span>
            </li>
          ))}
        </ul>
        <div className="flex gap-2 border-t pt-4 text-sm">
          <FlaskConical className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
          <p>
            <span className="font-semibold">This week: </span>
            {SAMPLE.test}
          </p>
        </div>
      </div>
    </figure>
  );
}
