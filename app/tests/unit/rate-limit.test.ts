import { describe, expect, it } from "vitest";
import { checkRateLimit, RATE_FREE_PER_USER, RATE_PER_IP, RATE_WINDOW_MS } from "@/lib/limits";

const now = Date.parse("2026-12-18T12:00:00Z");
const MIN = 60_000;
/** n requests, one a minute, the newest a minute ago. */
const times = (n: number) => Array.from({ length: n }, (_, i) => now - (i + 1) * MIN);

describe("checkRateLimit (spec 9, G26)", () => {
  it("a normal first visit (5 critiques) is far from the limit", () => {
    expect(checkRateLimit({ isPro: false, userTimes: times(5), ipTimes: times(5), now }).allowed).toBe(true);
  });

  it("free users get 10 an hour; the 11th is refused with a retry time", () => {
    expect(checkRateLimit({ isPro: false, userTimes: times(9), ipTimes: [], now }).allowed).toBe(true);
    const r = checkRateLimit({ isPro: false, userTimes: times(RATE_FREE_PER_USER), ipTimes: [], now });
    expect(r.allowed).toBe(false);
    if (!r.allowed) {
      expect(r.scope).toBe("user");
      // The oldest of the 10 (10 min ago) leaves the window in 50 minutes.
      expect(r.retryAt.getTime()).toBe(now - 10 * MIN + RATE_WINDOW_MS);
    }
  });

  it("Pro users get 30 an hour", () => {
    expect(checkRateLimit({ isPro: true, userTimes: times(29), ipTimes: [], now }).allowed).toBe(true);
    expect(checkRateLimit({ isPro: true, userTimes: times(30), ipTimes: [], now }).allowed).toBe(false);
  });

  it("an IP gets 30 an hour, shared by everyone behind it", () => {
    const r = checkRateLimit({ isPro: false, userTimes: [], ipTimes: times(RATE_PER_IP), now });
    expect(r.allowed).toBe(false);
    if (!r.allowed) expect(r.scope).toBe("ip");
    expect(checkRateLimit({ isPro: false, userTimes: [], ipTimes: times(29), now }).allowed).toBe(true);
  });

  it("requests older than an hour don't count", () => {
    const old = Array.from({ length: 20 }, () => now - RATE_WINDOW_MS - MIN);
    expect(checkRateLimit({ isPro: false, userTimes: old, ipTimes: old, now }).allowed).toBe(true);
  });

  it("an unknown IP skips the IP limit only", () => {
    expect(checkRateLimit({ isPro: false, userTimes: [], ipTimes: null, now }).allowed).toBe(true);
    expect(checkRateLimit({ isPro: false, userTimes: times(10), ipTimes: null, now }).allowed).toBe(false);
  });
});
