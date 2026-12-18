import "server-only";
import { createHash } from "node:crypto";
import { checkRateLimit, RATE_WINDOW_MS, type RateResult } from "@/lib/limits";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Rate limits on critiques (spec 9, G26), counted in `usage_events`. The IP is stored only
 * as a salted SHA-256 hash; without IP_HASH_SALT the IP limit is skipped (the user limit
 * still applies). In mock mode (tests) nothing is counted, so test runs can't lock anyone out.
 */
export function hashIp(request: Request): string | null {
  const salt = process.env.IP_HASH_SALT;
  const ip =
    request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  if (!salt || !ip) return null;
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex");
}

export async function rateLimit(request: Request, userId: string, isPro: boolean): Promise<RateResult> {
  if (process.env.AI_PROVIDER === "mock") return { allowed: true };
  const db = createAdminClient();
  const now = Date.now();
  const since = new Date(now - RATE_WINDOW_MS).toISOString();
  const ipHash = hashIp(request);

  const [byUser, byIp] = await Promise.all([
    db.from("usage_events").select("created_at").eq("kind", "critique").eq("user_id", userId).gte("created_at", since),
    ipHash
      ? db.from("usage_events").select("created_at").eq("kind", "critique").eq("ip_hash", ipHash).gte("created_at", since)
      : Promise.resolve({ data: null, error: null }),
  ]);
  if (byUser.error || byIp.error) {
    // Failing open: a database hiccup shouldn't block a founder; the AI quota is the backstop.
    console.error("rate limit check failed", byUser.error?.code ?? byIp.error?.code);
    return { allowed: true };
  }
  const toTimes = (rows: { created_at: string }[] | null) => (rows ?? []).map((r) => Date.parse(r.created_at));
  const result = checkRateLimit({
    isPro,
    userTimes: toTimes(byUser.data),
    ipTimes: ipHash ? toTimes(byIp.data) : null,
    now,
  });
  if (result.allowed) {
    const { error } = await db.from("usage_events").insert({ user_id: userId, ip_hash: ipHash, kind: "critique" });
    if (error) console.error("recording usage failed", error.code);
  }
  return result;
}
