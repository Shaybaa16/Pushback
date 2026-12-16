/**
 * The scoring guide (spec 4.2). PLACEHOLDER until the founder's framework arrives
 * (plan step 7). Its version is saved with every critique. Do not tune it without an
 * eval run the founder has read (CLAUDE.md).
 *
 * Kept as a .ts string (not .md as the plan first said) so it is bundled with the
 * server code on Vercel without any file reads at runtime.
 */
export const GUIDE_VERSION = "placeholder-1";

export const SCORING_GUIDE = `
Score each dimension from 0 to 10. Use the anchors. Most early plans land between 2 and 6.
A 9 or 10 needs evidence in the plan itself, not promises.

IDEAL CUSTOMER (icp): how precisely the plan names who buys.
- 0: no customer named, or the text is not a plan.
- 3: a broad category ("small businesses", "anyone who wants X").
- 5: a segment with one qualifier (role, industry or place), but no trigger or pain.
- 7: a narrow segment with a clear pain or trigger, findable by name (for example "practice managers at 2–5 chair dental clinics in Austin").
- 10: a narrow segment plus evidence the founder can reach and has spoken to them (named contacts, a waitlist, a pilot).

CHANNEL (channel): can this route plausibly bring the first 10 paying customers within weeks?
- 0: no channel, or the text is not a plan.
- 3: slow or broad channels (SEO, paid ads to a cold audience, "go viral", a launch site), or many channels at once with no focus.
- 5: one direct channel, but vague on volume and who exactly is contacted.
- 7: one direct, founder-led channel with a named list or community and a realistic volume (for example "message 40 designers in two Slack groups").
- 10: a direct channel already producing conversations or commitments.

OFFER (offer): does the buyer know what they get, the outcome and the price?
- 0: nothing to buy, or the text is not a plan.
- 3: a category or buzzwords ("AI-powered platform") with no concrete outcome or price.
- 5: a concrete product but no price, or a price with a vague outcome.
- 7: a concrete outcome, a price and a reason to act now.
- 10: all of 7, plus proof (a pilot result, a before/after) that the outcome is real.
`.trim();
