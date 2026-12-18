/**
 * A small trend line of a plan's total score (0–30) across versions (spec 3.6). One series:
 * no legend, a 2px line, an 8px end dot; the numbers are in text beside it and in the
 * accessible label, so the line is never the only way to read the trend.
 */
const W = 88;
const H = 28;
const PAD = 5;
const MAX = 30;

export function ScoreSparkline({ totals }: { totals: number[] }) {
  if (totals.length === 0) return null;
  const first = totals[0];
  const last = totals.at(-1)!;
  const label =
    totals.length === 1
      ? `Total score ${last} out of ${MAX}`
      : `Total score ${totals.join(", ")} across ${totals.length} versions`;

  const step = totals.length > 1 ? (W - PAD * 2) / (totals.length - 1) : 0;
  const pts = totals.map((t, i) => ({
    x: totals.length > 1 ? PAD + i * step : W / 2,
    y: PAD + (1 - t / MAX) * (H - PAD * 2),
    t,
    n: i + 1,
  }));
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const end = pts.at(-1)!;
  const diff = last - first;

  return (
    <div className="flex items-center gap-2" data-testid="sparkline">
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="overflow-visible">
        <line x1={PAD} x2={W - PAD} y1={H - PAD} y2={H - PAD} className="stroke-border" strokeWidth={1} />
        {pts.length > 1 ? (
          <path d={d} fill="none" className="stroke-primary" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        ) : null}
        {pts.map((p) => (
          <g key={p.n}>
            {/* A bigger invisible target for the hover title. */}
            <circle cx={p.x} cy={p.y} r={8} fill="transparent">
              <title>{`v${p.n}: ${p.t}/${MAX}`}</title>
            </circle>
          </g>
        ))}
        <circle cx={end.x} cy={end.y} r={4} className="fill-primary stroke-background" strokeWidth={2} />
      </svg>
      <span className="text-sm font-semibold tabular-nums" aria-hidden>
        {last}
        <span className="font-normal text-muted-foreground">/{MAX}</span>
        {totals.length > 1 && diff !== 0 ? (
          <span className="ml-1 text-xs font-medium text-muted-foreground">
            {diff > 0 ? "▲" : "▼"}
            {Math.abs(diff)}
          </span>
        ) : null}
      </span>
    </div>
  );
}
