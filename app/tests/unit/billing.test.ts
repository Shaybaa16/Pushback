import { describe, expect, it } from "vitest";
import { proFromStatus, returnPath, sessionGrantsPro } from "@/lib/billing";

describe("proFromStatus (spec 6.2)", () => {
  it("keeps Pro on for active, trialing and past_due", () => {
    for (const s of ["active", "trialing", "past_due"]) expect(proFromStatus(s)).toBe(true);
  });
  it("turns Pro off for cancelled, unpaid, incomplete and paused", () => {
    for (const s of ["canceled", "unpaid", "incomplete", "incomplete_expired", "paused"]) {
      expect(proFromStatus(s)).toBe(false);
    }
  });
});

describe("sessionGrantsPro (G9)", () => {
  const paid = { status: "complete", payment_status: "paid", client_reference_id: "user-1" };
  it("grants Pro for a complete, paid session of the same user", () => {
    expect(sessionGrantsPro(paid, "user-1")).toBe(true);
  });
  it("refuses another user's session", () => {
    expect(sessionGrantsPro(paid, "user-2")).toBe(false);
  });
  it("refuses an unpaid or open session", () => {
    expect(sessionGrantsPro({ ...paid, payment_status: "unpaid" }, "user-1")).toBe(false);
    expect(sessionGrantsPro({ ...paid, status: "open" }, "user-1")).toBe(false);
  });
});

describe("returnPath", () => {
  it("returns to the plan, or to the tool for a new plan; never anywhere else", () => {
    expect(returnPath("0f8fad5b-d9cb-469f-a165-70867728950e")).toBe("/p/0f8fad5b-d9cb-469f-a165-70867728950e");
    expect(returnPath(null)).toBe("/");
    expect(returnPath("../evil")).toBe("/");
    expect(returnPath("https://evil.example")).toBe("/");
  });
});
