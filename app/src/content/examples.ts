import type { PlanInput } from "@/lib/input";

/** The three "Try an example" plans (docs/examples.md). Text must match exactly. */
export type Example = PlanInput & { id: string; label: string };

export const EXAMPLES: readonly Example[] = [
  {
    id: "meal-planner",
    label: "An AI meal planner",
    offer:
      "An AI meal-planning app that builds a weekly menu and grocery list from what's in your fridge. It's for anyone who wants to eat healthier and waste less food.",
    channel:
      "Post short videos on TikTok and Instagram, run some Facebook ads, reach out to fitness influencers, and launch on Product Hunt.",
  },
  {
    id: "invoicing",
    label: "Invoicing for freelance designers",
    offer:
      "A simple invoicing and late-payment chaser for freelance graphic designers in the UK. $12/month, and it sends polite automatic reminders so they get paid on time.",
    channel:
      "I'll write SEO blog posts about getting paid as a freelancer, so designers find us on Google and sign up.",
  },
  {
    id: "dental",
    label: "A tool for dental clinics",
    offer:
      "An AI-powered patient engagement platform for small dental clinics (2–5 chairs) in Austin, Texas.",
    channel: "Visit clinics in person and cold-email practice managers, offering a free demo.",
  },
];

/** True only for an exact match with one example, after the same cleaning as all input. */
export function matchExample(plan: PlanInput): Example | null {
  return EXAMPLES.find((e) => e.offer === plan.offer && e.channel === plan.channel) ?? null;
}
