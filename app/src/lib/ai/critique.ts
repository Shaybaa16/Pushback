import { APICallError, generateText, LoadAPIKeyError, Output } from "ai";
import type { PlanInput } from "@/lib/input";
import { buildSystemPrompt, buildUserPrompt } from "./prompt";
import { getModelChain, type ModelEntry } from "./provider";
import { critiqueSchema, type Critique } from "./schema";
import { GUIDE_VERSION } from "./scoring-guide";

export type CritiqueResult = {
  critique: Critique;
  model: string;
  guideVersion: string;
  msTotal: number;
  attempts: number;
};

/** "capacity": every provider refused or errored. "invalid": answers came back but never passed the schema. */
export class CritiqueError extends Error {
  constructor(
    readonly kind: "capacity" | "invalid",
    readonly causes: unknown[],
  ) {
    super(`critique failed: ${kind}`);
  }
}

/**
 * Gets one full critique (spec 4). Each model gets up to 2 tries when its answer fails
 * the schema (spec 4.1: 1 automatic retry). A provider error (rate limit, server error,
 * overload) moves straight to the next model in the chain (spec 4.3, G14).
 */
export async function critique(
  plan: PlanInput,
  chain: ModelEntry[] = getModelChain(),
): Promise<CritiqueResult> {
  const started = Date.now();
  const system = buildSystemPrompt();
  const prompt = buildUserPrompt(plan);
  const causes: unknown[] = [];
  let attempts = 0;
  let lastWasProviderError = false;

  for (const entry of chain) {
    for (let tryNo = 0; tryNo < 2; tryNo++) {
      attempts++;
      try {
        const { output } = await generateText({
          model: entry.model,
          system,
          prompt,
          output: Output.object({ schema: critiqueSchema }),
          temperature: 0.2,
          maxRetries: 0,
          providerOptions: entry.providerOptions,
          abortSignal: AbortSignal.timeout(entry.timeoutMs ?? 30_000),
        });
        const parsed = critiqueSchema.parse(output);
        return {
          critique: parsed,
          model: entry.id,
          guideVersion: GUIDE_VERSION,
          msTotal: Date.now() - started,
          attempts,
        };
      } catch (error) {
        causes.push(error);
        lastWasProviderError = isProviderError(error);
        console.warn(
          `critique: ${entry.id} try ${tryNo + 1} failed (${lastWasProviderError ? "provider" : "invalid answer"}): ${summarise(error)}`,
        );
        if (lastWasProviderError) break; // next model
      }
    }
  }
  throw new CritiqueError(lastWasProviderError ? "capacity" : "invalid", causes);
}

function isProviderError(error: unknown): boolean {
  if (APICallError.isInstance(error)) {
    // A 400 from a bad JSON-schema answer is the model's fault, not the provider's.
    const body = error.responseBody ?? "";
    return !(error.statusCode === 400 && /json_validate_failed|schema/i.test(body));
  }
  // A missing key is a setup problem with this provider: skip it, don't retry it.
  if (LoadAPIKeyError.isInstance(error)) return true;
  return error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
}

/** A short error line for logs: never the founder's text. */
function summarise(error: unknown): string {
  if (APICallError.isInstance(error)) {
    // Only the status and error code: the body can echo the model's answer, which may quote the plan.
    const code = /"code"\s*:\s*"([^"]+)"/.exec(error.responseBody ?? "")?.[1] ?? "unknown";
    return `${error.statusCode} ${code}`;
  }
  if (error instanceof Error) return error.name;
  return "unknown error";
}
