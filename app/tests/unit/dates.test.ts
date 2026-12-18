import { describe, expect, it } from "vitest";
import { formatDistanceToNowStrict } from "@/lib/dates";

describe("formatDistanceToNowStrict", () => {
  const now = Date.parse("2026-12-18T12:00:00Z");
  it("reads naturally", () => {
    expect(formatDistanceToNowStrict("2026-12-18T11:59:40Z", now)).toBe("just now");
    expect(formatDistanceToNowStrict("2026-12-18T11:55:00Z", now)).toBe("5 min ago");
    expect(formatDistanceToNowStrict("2026-12-18T09:00:00Z", now)).toBe("3 h ago");
    expect(formatDistanceToNowStrict("2026-12-17T12:00:00Z", now)).toBe("1 day ago");
    expect(formatDistanceToNowStrict("2026-12-01T12:00:00Z", now)).toBe("1 Dec 2026");
  });
});
