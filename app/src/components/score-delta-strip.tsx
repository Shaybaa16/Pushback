import { SCORE_LABELS } from "@/components/score-card";
import type { ScoreChange } from "@/lib/scores";
import { cn } from "@/lib/utils";

const DIRECTION = {
  up: { mark: "▲", words: "up", style: "border-green-200 bg-green-50 text-green-800" },
  down: { mark: "▼", words: "down", style: "border-red-200 bg-red-50 text-red-800" },
  same: { mark: "=", words: "no change", style: "border-border bg-muted text-muted-foreground" },
} as const;

/**
 * Spec 3.3: above a re-score, each score against the previous version, e.g.
 * "Ideal customer 3 → 7 ▲". Direction is in words for screen readers, never colour alone.
 */
export function ScoreDeltaStrip({ changes, fromN }: { changes: ScoreChange[]; fromN: number }) {
  return (
    <section aria-labelledby="delta-heading" className="flex flex-col gap-2" data-testid="score-delta-strip">
      <h3 id="delta-heading" className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        Change since v{fromN}
      </h3>
      <ul className="flex flex-wrap gap-2">
        {changes.map((c) => {
          const d = DIRECTION[c.direction];
          return (
            <li
              key={c.key}
              className={cn("flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm", d.style)}
              data-testid={`delta-${c.key}`}
              data-direction={c.direction}
            >
              <span className="font-medium">{SCORE_LABELS[c.key]}</span>
              <span className="font-semibold tabular-nums">
                {c.from} → {c.to}
              </span>
              <span aria-hidden>{d.mark}</span>
              <span className="sr-only">{d.words}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
