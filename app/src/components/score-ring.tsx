import { scoreBand } from "@/lib/scores";
import { cn } from "@/lib/utils";

const BAND_STROKE = { low: "stroke-red-400", mid: "stroke-amber-400", high: "stroke-emerald-400" } as const;
const BAND_TEXT = { low: "text-red-300", mid: "text-amber-200", high: "text-emerald-300" } as const;
const BAND_WORD = { low: "Weak", mid: "Shaky", high: "Strong" } as const;

/**
 * The headline number: the total of the three scores out of 30, as a ring (the pattern of
 * scored-report tools: a headline first, the breakdown under it). The number and a word are
 * always shown, so the colour is never the only signal.
 */
export function ScoreRing({ total, max = 30, size = 84 }: { total: number; max?: number; size?: number }) {
  const band = scoreBand(Math.round((total / max) * 10));
  const r = (size - 10) / 2;
  const c = 2 * Math.PI * r;
  const filled = Math.max(0, Math.min(1, total / max)) * c;
  return (
    <div className="flex items-center gap-3" data-testid="score-ring" data-band={band}>
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={7} className="stroke-muted" />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            strokeWidth={7}
            strokeLinecap="round"
            strokeDasharray={`${filled} ${c}`}
            className={cn(BAND_STROKE[band], "transition-[stroke-dasharray] duration-700 ease-out")}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
          <span className="text-2xl font-bold tabular-nums">{total}</span>
          <span className="text-[11px] text-muted-foreground">/{max}</span>
        </div>
      </div>
      <div className="flex flex-col">
        <span className={cn("text-sm font-semibold", BAND_TEXT[band])}>{BAND_WORD[band]}</span>
        <span className="text-xs text-muted-foreground">Total score</span>
      </div>
      <span className="sr-only">{`Total score ${total} out of ${max}: ${BAND_WORD[band]}.`}</span>
    </div>
  );
}
