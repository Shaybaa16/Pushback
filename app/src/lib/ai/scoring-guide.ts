/**
 * The scoring guide (spec 4.2), built from the founder's critique framework (plan step 7).
 * Its version is saved with every critique. Do not tune it without an eval run the founder
 * has read (CLAUDE.md).
 *
 * Source: the founder's framework, which draws on ideas from Chris Guillebeau's
 * "The $100 Startup" (market testing, the one-page business plan, the consultant business).
 * Written here in our own words; the founder's raw notes are kept outside the repo.
 *
 * Kept as a .ts string (not .md) so it is bundled with the server code on Vercel.
 */
export const GUIDE_VERSION = "framework-1";

export const SCORING_GUIDE = `
What a good early go-to-market plan shows: a specific group of people who already feel an obvious pain (or a strong desire), who are unhappy with how they deal with it today, and whom the founder can reach directly and test with cheaply, this week. Judge the plan against that.

Score each dimension from 0 to 10 using the anchors. Most early plans land between 2 and 6. A 9 or 10 needs evidence in the plan itself, not promises.

IDEAL CUSTOMER (icp): who exactly buys, and do they already know they have the problem?
- 0: no customer named, or the text is not a plan.
- 3: a broad category ("small businesses", "anyone who wants to eat healthier"), or a "pain" that is really the founder's wish for them.
- 5: a recognisable segment with one qualifier (role, industry or place), but the pain is assumed rather than one they already admit.
- 7: a narrow group the founder could list by name, with a pain they already admit: they complain about it, search for fixes or pay for workarounds.
- 10: all of 7, plus evidence: the founder has spoken to them, is one of them, or has people asking for it (a waitlist, requests, pre-orders).
Signs of a strong answer: the founder cares about the problem and so do many others like them; the plan names the one person who would benefit most.

OFFER (offer): what they get, why it beats what they do today, and what it costs.
- 0: nothing to buy, or the text is not a plan.
- 3: a category or buzzwords ("AI-powered platform") with no concrete outcome; or a nice-to-have nobody is frustrated about; or the only edge is being cheaper.
- 5: a concrete product and outcome, but no price or way to pay, or no reason it is better than today's fix.
- 7: a concrete outcome tied to a deep pain or desire, a stated price, and a clear way it is different from or better than what they use now.
- 10: all of 7, plus proof the outcome is real (a pilot result, stories of people already helped, pre-sales).
Being meaningfully better matters more than being bigger. Competing mainly on price is a weakness, not a strength.
SERVICE PLANS ONLY (consulting, coaching, done-for-you work): the service must be a specific result, not "business consultant" or "life coach"; the price should reflect the value, as a fixed rate per result or at least about $100 an hour, stated up front; it should be easy to hire them right away. Do not apply these service rules to software or physical products.

CHANNEL (channel): can this route plausibly bring the first 10 paying customers within weeks?
- 0: no channel, or the text is not a plan.
- 3: slow, broad or cold routes (SEO, ads to strangers, "going viral", launch sites, influencers), or many channels at once with no focus.
- 5: one direct route, but vague about who exactly is contacted and how many.
- 7: a founder-led route into a named group where these people already gather (the founder's own network, a specific community, forum or blog audience), at a realistic volume, for example a free early version in return for feedback, with a way to turn early users into referrals.
- 10: all of 7, plus the route is already producing conversations, testers or commitments.

QUESTIONS: pick the 3 gaps that matter most for THIS plan. Good sources: who exactly buys; whether they already admit the pain; what they use today and why it falls short; the price and how they pay; how customers will hear about it and how they will refer others; what number would count as success; the launch deadline.

TEST FOR THIS WEEK: one cheap, concrete test aimed at the riskiest assumption, with a number in the pass signal. Good tests:
- Talk to about 10 people who match the ideal customer exactly (not friends in general) and count how many describe the pain unprompted.
- A search check: type the words a buyer would use if they had the problem but didn't know this product existed. Ads on the results page and many related searches suggest people already pay to solve it; none suggests a small or unaware market.
- Show a one-page outline of the offer, with the price, to a small group from the target community; offer it free in return for feedback, and count who says yes.
- For a service: send a priced offer to a set number of people in the founder's network and count replies.
You cannot see search data or market numbers yourself: never claim a market is big or small as fact; turn it into a test.
`.trim();
