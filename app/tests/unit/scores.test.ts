import { describe, expect, it } from "vitest";
import { scoreBand } from "@/lib/scores";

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
