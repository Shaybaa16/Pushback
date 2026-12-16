import { critique, CritiqueError } from "@/lib/ai/critique";
import { validatePlan } from "@/lib/input";
import { matchExample } from "@/content/examples";

/**
 * POST /api/critique  { offer, channel } → { critique, model, guideVersion, msTotal, isExample }
 *
 * Step 2 of plan.md: no database, limits or sign-in yet (steps 5, 8 and 13 add them).
 */
export const maxDuration = 120;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }

  const input = validatePlan(body);
  if (!input.ok) {
    return Response.json({ error: "invalid_input", fields: input.errors }, { status: 400 });
  }

  try {
    const result = await critique(input.plan);
    return Response.json({ ...result, isExample: matchExample(input.plan) !== null });
  } catch (error) {
    if (error instanceof CritiqueError) {
      console.error("critique failed", error.kind, error.causes.map(describe));
      return error.kind === "capacity"
        ? Response.json({ error: "capacity" }, { status: 503 })
        : Response.json({ error: "critique_failed" }, { status: 502 });
    }
    console.error("critique crashed", describe(error));
    return Response.json({ error: "critique_failed" }, { status: 500 });
  }
}

/** Error summaries for logs: never the founder's text. */
function describe(error: unknown): string {
  return error instanceof Error ? error.name : "unknown error";
}
