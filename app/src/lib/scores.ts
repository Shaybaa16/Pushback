/**
 * Score helpers (spec 3.3, 3.6, 11): colour bands, the change between two versions, the trend.
 */
export type ScoreBand = "low" | "mid" | "high";
export type ScoreKey = "icp" | "channel" | "offer";
export type ScoreSet = Record<ScoreKey, number>;
export type Direction = "up" | "down" | "same";
export type ScoreChange = { key: ScoreKey; from: number; to: number; diff: number; direction: Direction };

export const SCORE_KEYS: readonly ScoreKey[] = ["icp", "channel", "offer"];

/** Spec 11: 0–3 red, 4–6 amber, 7–10 green. The UI always shows the number too. */
export function scoreBand(score: number): ScoreBand {
  if (score <= 3) return "low";
  if (score <= 6) return "mid";
  return "high";
}

/** Spec 3.3: each score from the previous version to this one, with ▲ / ▼ / =. */
export function scoreChanges(previous: ScoreSet, current: ScoreSet): ScoreChange[] {
  return SCORE_KEYS.map((key) => {
    const diff = current[key] - previous[key];
    return {
      key,
      from: previous[key],
      to: current[key],
      diff,
      direction: diff > 0 ? "up" : diff < 0 ? "down" : "same",
    };
  });
}

export function totalScore(scores: ScoreSet): number {
  return SCORE_KEYS.reduce((sum, k) => sum + scores[k], 0);
}

/** Spec 3.6: the total score across versions, oldest first, and its overall direction. */
export function scoreTrend(versions: ScoreSet[]): { totals: number[]; direction: Direction } {
  const totals = versions.map(totalScore);
  const diff = totals.length < 2 ? 0 : totals.at(-1)! - totals[0];
  return { totals, direction: diff > 0 ? "up" : diff < 0 ? "down" : "same" };
}
