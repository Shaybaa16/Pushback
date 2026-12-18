/**
 * The price and the free limits, in one place (spec 6 and 13). The pricing box and the
 * paywall read these numbers, so changing the offer is a one-file edit.
 *
 * The free rules themselves (spec 6.1) are added here as pure functions in plan step 8.
 */
export const PRO_PRICE_USD = 19;
/** Plans of their own a free user may critique (examples don't count, spec 6.1 rule 1). */
export const FREE_OWN_PLANS = 1;
/** Re-scores a free user gets on that plan (spec 6.1 rule 3: v1 + this many). */
export const FREE_RESCORES = 1;
