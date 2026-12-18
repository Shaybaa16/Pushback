import { describe, expect, it } from "vitest";
import { scoreBand, scoreChanges, scoreTrend, totalScore } from "@/lib/scores";

describe("scoreBand (spec 11)", () => {
  it("puts 0–3 in the red band", () => {
    for (const s of [0, 1, 2, 3]) expect(scoreBand(s)).toBe("low");
  });
  it("puts 4–6 in the amber band", () => {
    for (const s of [4, 5, 6]) expect(scoreBand(s)).toBe("mid");
  });
  it("puts 7–10 in the green band", () => {
    for (const s of [7, 8, 9, 10]) expect(scoreBand(s)).toBe("high");
  });
});

describe("scoreChanges (spec 3.3)", () => {
  it("gives from → to, the difference and the direction for each score, in a fixed order", () => {
    const changes = scoreChanges({ icp: 3, channel: 5, offer: 6 }, { icp: 7, channel: 5, offer: 4 });
    expect(changes).toEqual([
      { key: "icp", from: 3, to: 7, diff: 4, direction: "up" },
      { key: "channel", from: 5, to: 5, diff: 0, direction: "same" },
      { key: "offer", from: 6, to: 4, diff: -2, direction: "down" },
    ]);
  });
});

describe("scoreTrend (spec 3.6)", () => {
  it("totals each version and compares the last with the first", () => {
    const v1 = { icp: 2, channel: 3, offer: 5 };
    const v2 = { icp: 6, channel: 4, offer: 5 };
    const v3 = { icp: 5, channel: 4, offer: 5 };
    expect(totalScore(v1)).toBe(10);
    expect(scoreTrend([v1, v2, v3])).toEqual({ totals: [10, 15, 14], direction: "up" });
    expect(scoreTrend([v2, v1])).toEqual({ totals: [15, 10], direction: "down" });
  });
  it("is flat for a single version or none", () => {
    expect(scoreTrend([{ icp: 4, channel: 4, offer: 4 }]).direction).toBe("same");
    expect(scoreTrend([])).toEqual({ totals: [], direction: "same" });
  });
});
