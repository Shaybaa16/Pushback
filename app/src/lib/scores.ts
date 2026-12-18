/**
 * Score helpers (spec 3.3, 3.6, 11). Deltas and trends are added in plan step 6.
 */
export type ScoreBand = "low" | "mid" | "high";

/** Spec 11: 0–3 red, 4–6 amber, 7–10 green. The UI always shows the number too. */
export function scoreBand(score: number): ScoreBand {
  if (score <= 3) return "low";
  if (score <= 6) return "mid";
  return "high";
}
