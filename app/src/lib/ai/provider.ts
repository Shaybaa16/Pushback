import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createGroq } from "@ai-sdk/groq";
import type { generateText, LanguageModel } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import mockCritique from "./fixtures/mock-critique.json";

/**
 * The only file that imports an AI provider SDK (CLAUDE.md). Chooses the model chain
 * from AI_PROVIDER: the first model is tried first, the rest are fallbacks (spec 4.3).
 */
type ProviderOptions = Parameters<typeof generateText>[0]["providerOptions"];

export type ModelEntry = {
  /** Saved as `versions.model`, e.g. "groq/openai/gpt-oss-120b". */
  id: string;
  model: LanguageModel;
  providerOptions?: ProviderOptions;
  /** Give up on this model after this long and move to the next one. */
  timeoutMs?: number;
};

export const GROQ_MODEL = process.env.GROQ_MODEL ?? "openai/gpt-oss-120b";
/** Groq rate limits are per model, so a second Groq model covers the main one's daily limit. */
export const GROQ_BACKUP_MODEL = process.env.GROQ_BACKUP_MODEL ?? "openai/gpt-oss-20b";
/** Fastest answer in the step 2 spike (thinking off). Gemini's free tier was often overloaded. */
export const GEMINI_MODEL = process.env.GEMINI_MODEL ?? "gemini-3.6-flash";
/** Low: same quality as medium in the step 3 evals, about half the time (S6b). Founder decision 2026-12-18. */
export const REASONING_EFFORT = (process.env.GROQ_REASONING_EFFORT ?? "low") as "low" | "medium" | "high";

function groqEntry(
  modelId: string = GROQ_MODEL,
  effort: "low" | "medium" | "high" = REASONING_EFFORT,
): ModelEntry {
  return {
    id: `groq/${modelId}`,
    model: createGroq()(modelId),
    timeoutMs: 30_000,
    providerOptions: {
      groq: {
        reasoningEffort: effort,
        // Strict mode rejects a whole answer over one long string; Zod checks the result instead.
        strictJsonSchema: false,
      },
    },
  };
}

function geminiEntry(): ModelEntry {
  return {
    id: `google/${GEMINI_MODEL}`,
    model: createGoogleGenerativeAI()(GEMINI_MODEL),
    providerOptions: { google: { thinkingConfig: { thinkingBudget: 0 } } },
    timeoutMs: 25_000,
  };
}

/** A fixed critique for e2e tests and CI: no network, no quota (spec 4.3, G17). */
export function mockEntry(text: string = JSON.stringify(mockCritique)): ModelEntry {
  return {
    id: "mock",
    model: new MockLanguageModelV4({
      doGenerate: async () => ({
        content: [{ type: "text", text }],
        finishReason: { unified: "stop", raw: undefined },
        usage: {
          inputTokens: { total: 0, noCache: 0, cacheRead: undefined, cacheWrite: undefined },
          outputTokens: { total: 0, text: 0, reasoning: undefined },
        },
        warnings: [],
      }),
    }),
  };
}

export function getModelChain(provider = process.env.AI_PROVIDER ?? "groq"): ModelEntry[] {
  switch (provider) {
    case "mock":
      return [mockEntry()];
    case "gemini":
      return [geminiEntry(), groqEntry(), groqEntry(GROQ_BACKUP_MODEL)];
    case "groq":
    default:
      return [groqEntry(), groqEntry(GROQ_BACKUP_MODEL), geminiEntry()];
  }
}

/**
 * Models that grade critiques in the evals. Never the model that wrote the critique
 * (docs/evals.md, G18). Gemini first; its free tier is flaky (S3), so Groq models follow.
 */
export function getJudgeChain(writerId: string): ModelEntry[] {
  // Judges always reason at medium, whatever the writer uses: a sloppy judge makes the
  // must-catch numbers noise (found 2026-12-18 after the writer moved to low).
  const all = [
    { ...geminiEntry(), timeoutMs: 40_000 },
    groqEntry(GROQ_BACKUP_MODEL, "medium"),
    groqEntry(GROQ_MODEL, "medium"),
  ];
  return all.filter((e) => e.id !== writerId);
}
