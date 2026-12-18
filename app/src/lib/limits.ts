/**
 * The price, the free limits and the free rules (spec 6 and 13), in one place. The pricing
 * box, the paywall and the API all read from here, so changing the offer is a one-file edit.
 */
export const PRO_PRICE_USD = 19;
/** Plans of their own a free user may critique (examples don't count, spec 6.1 rule 1). */
export const FREE_OWN_PLANS = 1;
/** Re-scores a free user gets on that plan (spec 6.1 rule 3: v1 + this many). */
export const FREE_RESCORES = 1;
/** Own versions allowed on the free plan: the first critique + the free re-scores. */
export const FREE_OWN_VERSIONS = 1 + FREE_RESCORES;

export type PaywallTrigger = "rescore" | "new_plan" | "export";

export type FreeRuleInput = {
  isPro: boolean;
  /** Both fields exactly match an example (spec 5). */
  isExample: boolean;
  /** The plan being re-scored, or null for a new plan. */
  planId: string | null;
  /**
   * The user's own versions per plan: versions with is_example = false and status not
   * `failed` (spec 6.1). Plans with none are left out.
   */
  ownVersionsByPlan: Record<string, number>;
};

export type FreeRuleResult = { allowed: true } | { allowed: false; trigger: PaywallTrigger };

/**
 * Spec 6.1, rules 1–7. Rate limits (spec 9) are checked separately.
 * 1. An unchanged example is always allowed.
 * 2. A free user may have one plan with own versions.
 * 3. That plan holds at most FREE_OWN_VERSIONS own versions.
 * 4. One more own version on that plan → paywall, trigger "rescore".
 * 5. An own version on a different plan → paywall, trigger "new_plan".
 * 6. An example plan that's edited becomes the user's own plan (its example v1 doesn't count).
 * 7. Pro users skip rules 2–5.
 */
export function checkFreeRules(input: FreeRuleInput): FreeRuleResult {
  if (input.isExample) return { allowed: true }; // rule 1
  if (input.isPro) return { allowed: true }; // rule 7

  const ownPlans = Object.entries(input.ownVersionsByPlan).filter(([, n]) => n > 0);
  const onThisPlan = input.planId ? (input.ownVersionsByPlan[input.planId] ?? 0) : 0;
  const otherOwnPlans = ownPlans.filter(([id]) => id !== input.planId).length;

  // Rules 2 and 5 (and 6: an example plan with no own versions yet is free to become theirs).
  if (otherOwnPlans >= FREE_OWN_PLANS) return { allowed: false, trigger: "new_plan" };
  // Rules 3 and 4.
  if (onThisPlan >= FREE_OWN_VERSIONS) return { allowed: false, trigger: "rescore" };
  return { allowed: true };
}

/** For the hint under the re-score button (spec 3.2): free re-scores left on a plan. */
export function freeRescoresLeft(ownVersionsOnPlan: number): number {
  return Math.max(0, FREE_OWN_VERSIONS - Math.max(ownVersionsOnPlan, 1));
}

// ---------------------------------------------------------------------------
// Rate limits (spec 9, G26). Examples count too. Pure: the caller passes the
// times of this user's and this IP's critiques in the last hour.
// ---------------------------------------------------------------------------

export const RATE_WINDOW_MS = 60 * 60 * 1000;
export const RATE_FREE_PER_USER = 10;
export const RATE_PRO_PER_USER = 30;
export const RATE_PER_IP = 30;

export type RateInput = {
  isPro: boolean;
  /** Start times (ms) of this user's critiques in the window. */
  userTimes: number[];
  /** Start times (ms) of this IP's critiques in the window; null when the IP is unknown. */
  ipTimes: number[] | null;
  now: number;
};

export type RateResult = { allowed: true } | { allowed: false; retryAt: Date; scope: "user" | "ip" };

/** When the oldest request that keeps the count at the limit leaves the window. */
function retryAfter(times: number[], limit: number, now: number): Date {
  const inWindow = times.filter((t) => now - t < RATE_WINDOW_MS).sort((a, b) => a - b);
  const freeing = inWindow[inWindow.length - limit] ?? now;
  return new Date(freeing + RATE_WINDOW_MS);
}

export function checkRateLimit({ isPro, userTimes, ipTimes, now }: RateInput): RateResult {
  const userLimit = isPro ? RATE_PRO_PER_USER : RATE_FREE_PER_USER;
  const recent = (times: number[]) => times.filter((t) => now - t < RATE_WINDOW_MS).length;
  if (recent(userTimes) >= userLimit) {
    return { allowed: false, retryAt: retryAfter(userTimes, userLimit, now), scope: "user" };
  }
  if (ipTimes && recent(ipTimes) >= RATE_PER_IP) {
    return { allowed: false, retryAt: retryAfter(ipTimes, RATE_PER_IP, now), scope: "ip" };
  }
  return { allowed: true };
}
