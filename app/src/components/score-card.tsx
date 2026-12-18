import { scoreBand } from "@/lib/scores";
import { cn } from "@/lib/utils";

export const SCORE_LABELS = {
  icp: "Ideal customer",
  channel: "Channel",
  offer: "Offer",
} as const;

const BAND_STYLES = {
  low: "border-red-200 bg-red-50 text-red-800",
  mid: "border-amber-200 bg-amber-50 text-amber-900",
  high: "border-green-200 bg-green-50 text-green-800",
} as const;

export function ScoreCard({ label, score, reason }: { label: string; score: number; reason: string }) {
  const band = scoreBand(score);
  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-4" data-testid="score-card">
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
      <p className="text-sm leading-relaxed text-muted-foreground">{reason}</p>
    </div>
  );
}
