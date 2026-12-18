import { scoreBand } from "@/lib/scores";
import { cn } from "@/lib/utils";

export const SCORE_LABELS = {
  icp: "Ideal customer",
  channel: "Channel",
  offer: "Offer",
} as const;

const BAND_FILL = { low: "bg-red-400", mid: "bg-amber-400", high: "bg-emerald-400" } as const;

const BAND_STYLES = {
  low: "border-red-400/25 bg-red-400/10 text-red-300",
  mid: "border-amber-400/25 bg-amber-400/10 text-amber-200",
  high: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
} as const;

export function ScoreCard({ label, score, reason }: { label: string; score: number; reason: string }) {
  const band = scoreBand(score);
  return (
    <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-xs" data-testid="score-card">
      <div className="flex items-center justify-between gap-3">
        <h4 className="text-sm font-semibold">{label}</h4>
        <span
          className={cn("rounded-lg border px-2.5 py-1 text-lg leading-none font-bold tabular-nums", BAND_STYLES[band])}
          data-band={band}
        >
          {score}
          <span className="text-xs font-medium opacity-70">/10</span>
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div className={cn("h-full rounded-full", BAND_FILL[band])} style={{ width: `${score * 10}%` }} />
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">{reason}</p>
    </div>
  );
}
