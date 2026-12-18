import { describe, expect, it } from "vitest";
import { checkFreeRules, freeRescoresLeft, type FreeRuleInput } from "@/lib/limits";

const free = (over: Partial<FreeRuleInput>): FreeRuleInput => ({
  isPro: false,
  isExample: false,
  planId: null,
  ownVersionsByPlan: {},
  ...over,
});

describe("free rules (spec 6.1)", () => {
  it("rule 1: an unchanged example is always allowed, even past every limit", () => {
    const full = { a: 2, b: 1 };
    expect(checkFreeRules(free({ isExample: true, ownVersionsByPlan: full }))).toEqual({ allowed: true });
    expect(checkFreeRules(free({ isExample: true, planId: "a", ownVersionsByPlan: full }))).toEqual({ allowed: true });
  });

  it("rule 2: a free user's first own plan is allowed", () => {
    expect(checkFreeRules(free({}))).toEqual({ allowed: true });
  });

  it("rule 3: that plan may hold 2 own versions (the first critique + 1 re-score)", () => {
    expect(checkFreeRules(free({ planId: "a", ownVersionsByPlan: { a: 1 } }))).toEqual({ allowed: true });
  });

  it("rule 4: a 3rd own version on that plan opens the paywall (rescore)", () => {
    expect(checkFreeRules(free({ planId: "a", ownVersionsByPlan: { a: 2 } }))).toEqual({
      allowed: false,
      trigger: "rescore",
    });
  });

  it("rule 5: an own version on a different plan opens the paywall (new_plan)", () => {
    expect(checkFreeRules(free({ planId: null, ownVersionsByPlan: { a: 1 } }))).toEqual({
      allowed: false,
      trigger: "new_plan",
    });
    expect(checkFreeRules(free({ planId: "b", ownVersionsByPlan: { a: 1 } }))).toEqual({
      allowed: false,
      trigger: "new_plan",
    });
  });

  it("rule 6: an example plan, edited, becomes their own plan when they have none", () => {
    // Plan "ex" holds only an example version, so it has no own versions yet.
    expect(checkFreeRules(free({ planId: "ex", ownVersionsByPlan: {} }))).toEqual({ allowed: true });
    // ...but not when they already have a different own plan.
    expect(checkFreeRules(free({ planId: "ex", ownVersionsByPlan: { a: 1 } }))).toEqual({
      allowed: false,
      trigger: "new_plan",
    });
  });

  it("rule 7: Pro users skip rules 2–5", () => {
    const pro = { isPro: true, ownVersionsByPlan: { a: 9, b: 4 } };
    expect(checkFreeRules(free({ ...pro, planId: "a" }))).toEqual({ allowed: true });
    expect(checkFreeRules(free({ ...pro, planId: null }))).toEqual({ allowed: true });
  });

  it("failed versions don't count: callers pass only non-failed own versions", () => {
    // A plan with 1 done + 1 failed version is passed as 1.
    expect(checkFreeRules(free({ planId: "a", ownVersionsByPlan: { a: 1 } }))).toEqual({ allowed: true });
  });
});

describe("freeRescoresLeft", () => {
  it("counts down from 1 to 0", () => {
    expect(freeRescoresLeft(0)).toBe(1); // an example plan about to become theirs
    expect(freeRescoresLeft(1)).toBe(1);
    expect(freeRescoresLeft(2)).toBe(0);
    expect(freeRescoresLeft(5)).toBe(0);
  });
});
