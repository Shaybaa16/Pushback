/**
 * Input checks shared by the browser and the server (spec 9).
 * Each field: 20–500 characters and at least 4 words, after cleaning.
 */
export const FIELD_MIN_CHARS = 20;
export const FIELD_MAX_CHARS = 500;
export const FIELD_MIN_WORDS = 4;

export type PlanInput = { offer: string; channel: string };
export type FieldError = "too_short" | "too_long" | "too_few_words";
export type InputResult =
  | { ok: true; plan: PlanInput }
  | { ok: false; errors: Partial<Record<keyof PlanInput, FieldError>> };

/** Removes control characters (keeps newlines and tabs), collapses runs of blank lines, trims. */
export function cleanText(text: string): string {
  return text
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

export function checkField(text: string): FieldError | null {
  if (text.length < FIELD_MIN_CHARS) return "too_short";
  if (text.length > FIELD_MAX_CHARS) return "too_long";
  if (countWords(text) < FIELD_MIN_WORDS) return "too_few_words";
  return null;
}

/** Spec 3.6: a plan's title is the first ~60 characters of field 1, cut at a word. */
export function planTitle(offer: string): string {
  const flat = offer.replace(/\s+/g, " ").trim();
  if (flat.length <= 60) return flat;
  const cut = flat.slice(0, 60);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 30 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

export function validatePlan(raw: unknown): InputResult {
  const obj = (raw ?? {}) as Record<string, unknown>;
  const plan: PlanInput = {
    offer: cleanText(typeof obj.offer === "string" ? obj.offer : ""),
    channel: cleanText(typeof obj.channel === "string" ? obj.channel : ""),
  };
  const errors: Partial<Record<keyof PlanInput, FieldError>> = {};
  for (const key of ["offer", "channel"] as const) {
    const err = checkField(plan[key]);
    if (err) errors[key] = err;
  }
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, plan };
}
