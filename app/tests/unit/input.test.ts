import { describe, expect, it } from "vitest";
import { cleanText, planTitle, validatePlan } from "@/lib/input";
import { EXAMPLES, matchExample } from "@/content/examples";

const ok = "Bookkeeping for freelance designers in Leeds";
const channel = "Message 40 designers in two Slack groups this week";

describe("validatePlan", () => {
  it("accepts two valid fields", () => {
    expect(validatePlan({ offer: ok, channel })).toEqual({ ok: true, plan: { offer: ok, channel } });
  });
  it("rejects short, long and few-word fields", () => {
    expect(validatePlan({ offer: "too short", channel })).toMatchObject({ ok: false, errors: { offer: "too_short" } });
    expect(validatePlan({ offer: "x".repeat(501), channel })).toMatchObject({ ok: false, errors: { offer: "too_long" } });
    expect(validatePlan({ offer: "Supercalifragilistic expialidocious", channel })).toMatchObject({
      ok: false,
      errors: { offer: "too_few_words" },
    });
  });
  it("treats missing or non-string fields as empty", () => {
    expect(validatePlan(null)).toMatchObject({ ok: false, errors: { offer: "too_short", channel: "too_short" } });
    expect(validatePlan({ offer: 42, channel })).toMatchObject({ ok: false, errors: { offer: "too_short" } });
  });
  it("checks length after cleaning", () => {
    expect(validatePlan({ offer: `   ${ok}\u0000\u0007   `, channel })).toEqual({ ok: true, plan: { offer: ok, channel } });
  });
});

describe("cleanText", () => {
  it("removes control characters but keeps line breaks", () => {
    expect(cleanText("a\u0000b\r\nc\n\n\n\nd")).toBe("ab\nc\n\nd");
  });
});

describe("planTitle (spec 3.6)", () => {
  it("keeps a short offer whole, with spaces collapsed", () => {
    expect(planTitle("  Bookkeeping   for\nfreelance designers  ")).toBe("Bookkeeping for freelance designers");
  });
  it("cuts a long offer at a word, under ~60 characters, with an ellipsis", () => {
    const title = planTitle(EXAMPLES[0].offer);
    expect(title.endsWith("…")).toBe(true);
    expect(title.length).toBeLessThanOrEqual(61);
    expect(EXAMPLES[0].offer.startsWith(title.slice(0, -1))).toBe(true);
  });
});

describe("examples", () => {
  it("every example passes the input rules unchanged", () => {
    for (const e of EXAMPLES) expect(validatePlan(e)).toEqual({ ok: true, plan: { offer: e.offer, channel: e.channel } });
  });
  it("matches only exact text", () => {
    const e = EXAMPLES[0];
    expect(matchExample({ offer: e.offer, channel: e.channel })?.id).toBe(e.id);
    expect(matchExample({ offer: e.offer + " ", channel: e.channel })).toBeNull();
    expect(matchExample({ offer: e.offer, channel: e.channel.replace("TikTok", "Tiktok") })).toBeNull();
  });
});
