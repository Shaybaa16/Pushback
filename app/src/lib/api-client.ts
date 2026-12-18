import type { Critique } from "@/lib/ai/schema";
import type { FieldError, PlanInput } from "@/lib/input";
import type { PaywallTrigger } from "@/lib/limits";
import { ensureUser } from "@/lib/supabase/client";

/** What `POST /api/critique` returns on success. */
export type CritiqueResponse = {
  planId: string;
  n: number;
  critique: Critique;
  model: string;
  guideVersion: string;
  msTotal: number;
  isExample: boolean;
};

export type CritiqueFailure = (
  | { kind: "invalid_input"; fields: Partial<Record<keyof PlanInput, FieldError>> }
  | { kind: "capacity" }
  | { kind: "rate_limited"; retryAt?: string }
  | { kind: "not_found" }
  | { kind: "paywall"; trigger: PaywallTrigger }
  | { kind: "failed" }
) & {
  /** Set when the plan was saved before the AI failed, so the page can move to it. */
  planId?: string;
};

export type CritiqueOutcome = { ok: true; data: CritiqueResponse } | { ok: false; error: CritiqueFailure };

/**
 * Signs the visitor in anonymously if needed (spec 7), calls the critique API, and turns
 * every answer into one of the states in spec 10. `planId` = re-score that plan.
 */
export async function requestCritique(plan: PlanInput, planId?: string): Promise<CritiqueOutcome> {
  const session = await ensureUser().catch(() => "failed" as const);
  if (session === "rate_limited") return { ok: false, error: { kind: "rate_limited" } };
  if (session !== "ok") return { ok: false, error: { kind: "failed" } };

  let res: Response;
  try {
    res = await fetch("/api/critique", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...plan, planId }),
    });
  } catch {
    return { ok: false, error: { kind: "failed" } };
  }

  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (res.ok) return { ok: true, data: body as unknown as CritiqueResponse };
  const savedPlanId = typeof body.planId === "string" ? body.planId : undefined;
  if (res.status === 400 && body.error === "invalid_input") {
    return { ok: false, error: { kind: "invalid_input", fields: (body.fields ?? {}) as never } };
  }
  if (res.status === 404) return { ok: false, error: { kind: "not_found" } };
  if (res.status === 402) {
    const trigger = body.trigger === "new_plan" || body.trigger === "export" ? body.trigger : "rescore";
    return { ok: false, error: { kind: "paywall", trigger } };
  }
  if (res.status === 503) return { ok: false, error: { kind: "capacity", planId: savedPlanId } };
  if (res.status === 429) {
    return {
      ok: false,
      error: { kind: "rate_limited", retryAt: typeof body.retryAt === "string" ? body.retryAt : undefined },
    };
  }
  return { ok: false, error: { kind: "failed", planId: savedPlanId } };
}
