import type { Critique } from "@/lib/ai/schema";
import type { FieldError, PlanInput } from "@/lib/input";

/** What `POST /api/critique` returns on success. */
export type CritiqueResponse = {
  critique: Critique;
  model: string;
  guideVersion: string;
  msTotal: number;
  isExample: boolean;
};

export type CritiqueFailure =
  | { kind: "invalid_input"; fields: Partial<Record<keyof PlanInput, FieldError>> }
  | { kind: "capacity" }
  | { kind: "rate_limited"; retryAt?: string }
  | { kind: "failed" };

export type CritiqueOutcome = { ok: true; data: CritiqueResponse } | { ok: false; error: CritiqueFailure };

/** Calls the critique API and turns every answer into one of the states in spec 10. */
export async function requestCritique(plan: PlanInput, signal?: AbortSignal): Promise<CritiqueOutcome> {
  let res: Response;
  try {
    res = await fetch("/api/critique", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(plan),
      signal,
    });
  } catch {
    return { ok: false, error: { kind: "failed" } };
  }

  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (res.ok) return { ok: true, data: body as unknown as CritiqueResponse };
  if (res.status === 400 && body.error === "invalid_input") {
    return { ok: false, error: { kind: "invalid_input", fields: (body.fields ?? {}) as never } };
  }
  if (res.status === 503) return { ok: false, error: { kind: "capacity" } };
  if (res.status === 429) {
    return {
      ok: false,
      error: { kind: "rate_limited", retryAt: typeof body.retryAt === "string" ? body.retryAt : undefined },
    };
  }
  return { ok: false, error: { kind: "failed" } };
}
