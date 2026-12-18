import { rateLimit } from "@/lib/rate-limit";
import { critique, CritiqueError } from "@/lib/ai/critique";
import { validatePlan } from "@/lib/input";
import { matchExample } from "@/content/examples";
import { checkFreeRules } from "@/lib/limits";
import { failVersion, finishVersion, loadUsage, PlanNotFoundError, saveDraft, startVersion } from "@/lib/plans";
import { currentUserId } from "@/lib/supabase/server";

/**
 * POST /api/critique  { offer, channel, planId? }
 *   → { planId, n, critique, model, guideVersion, msTotal, isExample }
 *
 * Needs a Supabase user (anonymous is fine, spec 7). Saves a `pending` version first, then
 * `done` or `failed` (G19). Free rules → 402 with a trigger (step 8). Rate limits: step 13.
 */
export const maxDuration = 120;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }

  const userId = await currentUserId();
  if (!userId) return Response.json({ error: "no_session" }, { status: 401 });

  const input = validatePlan(body);
  if (!input.ok) {
    return Response.json({ error: "invalid_input", fields: input.errors }, { status: 400 });
  }

  const rawPlanId = (body as { planId?: unknown }).planId;
  const planId = typeof rawPlanId === "string" && rawPlanId ? rawPlanId : null;

  // Free rules (spec 6.1). A blocked edit is kept on the plan as a draft (spec 3.4).
  const isExample = matchExample(input.plan) !== null;
  let isPro = false;
  try {
    const usage = await loadUsage(userId);
    isPro = usage.isPro;
    const rule = checkFreeRules({ ...usage, isExample, planId });
    if (!rule.allowed) {
      if (planId) {
        await saveDraft(userId, planId, input.plan);
        // A plan id that isn't theirs: saveDraft changed nothing; the 402 reveals nothing either.
      }
      return Response.json({ error: "paywall", trigger: rule.trigger, planId }, { status: 402 });
    }
  } catch (error) {
    console.error("checking the free rules failed", describe(error));
    return Response.json({ error: "critique_failed" }, { status: 500 });
  }

  // Rate limits (spec 9): examples count too; a paywall answer above doesn't.
  const rate = await rateLimit(request, userId, isPro);
  if (!rate.allowed) {
    return Response.json(
      { error: "rate_limited", retryAt: rate.retryAt.toISOString() },
      { status: 429, headers: { "retry-after": String(Math.ceil((rate.retryAt.getTime() - Date.now()) / 1000)) } },
    );
  }

  let version: Awaited<ReturnType<typeof startVersion>>;
  try {
    version = await startVersion(userId, planId, input.plan);
  } catch (error) {
    if (error instanceof PlanNotFoundError) return Response.json({ error: "not_found" }, { status: 404 });
    console.error("saving the version failed", describe(error));
    return Response.json({ error: "critique_failed" }, { status: 500 });
  }

  try {
    const result = await critique(input.plan);
    await finishVersion(version.versionId, result);
    return Response.json({
      ...result,
      planId: version.planId,
      n: version.n,
      isExample,
    });
  } catch (error) {
    await failVersion(version.versionId).catch(() => {});
    const body = { planId: version.planId, n: version.n };
    if (error instanceof CritiqueError) {
      console.error("critique failed", error.kind, error.causes.map(describe));
      return error.kind === "capacity"
        ? Response.json({ error: "capacity", ...body }, { status: 503 })
        : Response.json({ error: "critique_failed", ...body }, { status: 502 });
    }
    console.error("critique crashed", describe(error));
    return Response.json({ error: "critique_failed", ...body }, { status: 500 });
  }
}

/** Error summaries for logs: never the founder's text. */
function describe(error: unknown): string {
  if (error && typeof error === "object" && "code" in error) return `db ${String(error.code)}`;
  return error instanceof Error ? error.name : "unknown error";
}
