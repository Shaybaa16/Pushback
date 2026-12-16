import { z } from "zod";

/**
 * The critique format (spec 4.1). This is the single definition: the API, the UI
 * and the evals all import it. Field order matters: the verdict comes first.
 *
 * Length targets are guidance for the model (in `.describe()` and the prompt), not
 * hard limits: Groq rejects a whole answer if one string runs a few characters long
 * (found in the step 2 spike). Evals check the lengths instead.
 */
const score = z.object({
  score: z.number().int().min(0).max(10).describe("Whole number from 0 to 10"),
  reason: z.string().min(1).describe("One line, at most 160 characters"),
});

export const critiqueSchema = z.object({
  verdict: z.string().min(1).describe("One blunt sentence, at most 160 characters"),
  riskiest_assumption: z.object({
    assumption: z
      .string()
      .min(1)
      .describe("The one belief that sinks the plan if wrong, at most 160 characters"),
    why_it_matters: z.string().min(1).describe("At most 240 characters"),
  }),
  scores: z.object({
    icp: score.describe("Ideal customer"),
    channel: score.describe("Channel to the first 10 customers"),
    offer: score.describe("Offer: what they buy, the outcome and the price"),
  }),
  questions: z
    .array(z.string().min(1))
    .length(3)
    .describe("Exactly 3 questions the founder can't answer yet"),
  test_this_week: z.object({
    action: z.string().min(1).describe("What to do, at most 240 characters"),
    time_needed: z.string().min(1).describe("For example '2 hours'"),
    pass_signal: z.string().min(1).describe("What result counts as a pass, at most 160 characters"),
  }),
});

export type Critique = z.infer<typeof critiqueSchema>;

/** Soft length targets from spec 4.1, checked by the evals (not enforced at runtime). */
export const LENGTH_TARGETS = {
  verdict: 160,
  assumption: 160,
  why_it_matters: 240,
  reason: 160,
  action: 240,
  pass_signal: 160,
} as const;
