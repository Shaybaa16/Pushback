import type { Critique } from "@/lib/ai/schema";
import type { PlanInput } from "@/lib/input";

const LABELS = { icp: "Ideal customer", channel: "Channel", offer: "Offer" } as const;

/** Spec 3.7: the latest version (plan + critique) as Markdown, for "Copy as Markdown". */
export function critiqueMarkdown(title: string, n: number, plan: PlanInput, critique: Critique): string {
  const s = critique.scores;
  return [
    `# ${title}`,
    "",
    `*Pushback critique, version ${n}*`,
    "",
    "## The plan",
    "",
    `**What are you selling, and to whom?** ${plan.offer}`,
    "",
    `**How will you get your first 10 customers?** ${plan.channel}`,
    "",
    "## Verdict",
    "",
    critique.verdict,
    "",
    "## Riskiest assumption",
    "",
    `**${critique.riskiest_assumption.assumption}**`,
    "",
    critique.riskiest_assumption.why_it_matters,
    "",
    "## Scores",
    "",
    ...(["icp", "channel", "offer"] as const).map((k) => `- **${LABELS[k]}: ${s[k].score}/10.** ${s[k].reason}`),
    "",
    "## 3 questions you can't answer yet",
    "",
    ...critique.questions.map((q, i) => `${i + 1}. ${q}`),
    "",
    "## Your test for this week",
    "",
    critique.test_this_week.action,
    "",
    `- **Time needed:** ${critique.test_this_week.time_needed}`,
    `- **It passes if:** ${critique.test_this_week.pass_signal}`,
    "",
  ].join("\n");
}
