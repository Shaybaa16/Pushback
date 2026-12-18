import { describe, expect, it } from "vitest";
import mock from "@/lib/ai/fixtures/mock-critique.json";
import { critiqueSchema } from "@/lib/ai/schema";
import { critiqueMarkdown } from "@/lib/export";

describe("critiqueMarkdown (spec 3.7)", () => {
  const critique = critiqueSchema.parse(mock);
  const md = critiqueMarkdown("Meal planner", 2, { offer: "An app for X", channel: "Talk to Y" }, critique);

  it("has the title, version and both plan fields", () => {
    expect(md.startsWith("# Meal planner\n")).toBe(true);
    expect(md).toContain("version 2");
    expect(md).toContain("**What are you selling, and to whom?** An app for X");
    expect(md).toContain("**How will you get your first 10 customers?** Talk to Y");
  });

  it("has all 5 parts of the critique, in order", () => {
    const order = ["## Verdict", "## Riskiest assumption", "## Scores", "## 3 questions", "## Your test"];
    const positions = order.map((h) => md.indexOf(h));
    expect(positions.every((p) => p > 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    expect(md).toContain(`- **Ideal customer: ${critique.scores.icp.score}/10.**`);
    expect(md).toContain(`3. ${critique.questions[2]}`);
  });
});
