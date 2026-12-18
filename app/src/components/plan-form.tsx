"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ExamplePicker } from "@/components/example-picker";
import { checkField, cleanText, FIELD_MAX_CHARS, type FieldError, type PlanInput } from "@/lib/input";

const COUNT_FROM = 400;

const FIELDS = [
  {
    key: "offer",
    label: "What are you selling, and to whom?",
    placeholder: "e.g. A $29/month scheduling tool for independent physiotherapists in Leeds.",
  },
  {
    key: "channel",
    label: "How will you get your first 10 customers?",
    placeholder: "e.g. Call the 40 clinics within 5 miles and offer a free month in exchange for feedback.",
  },
] as const;

const MESSAGES: Record<FieldError, string> = {
  too_short: "A bit more, please: at least 20 characters.",
  too_long: `Keep it under ${FIELD_MAX_CHARS} characters.`,
  too_few_words: "Use at least 4 words.",
};

type Props = {
  value: PlanInput;
  onChange: (value: PlanInput) => void;
  onSubmit: (plan: PlanInput) => void;
  submitLabel: string;
  busy?: boolean;
  /** Errors the server sent back for this text. */
  serverErrors?: Partial<Record<keyof PlanInput, FieldError>>;
  /** Shows "Try an example" (the landing page only). */
  showExamples?: boolean;
  /** Extra rule on top of the input checks, e.g. "the text has changed" for re-scores. */
  canSubmit?: (plan: PlanInput) => boolean;
  hint?: React.ReactNode;
};

/** The two-field plan form (spec 3.1), shared by the landing page and the re-score form. */
export function PlanForm({
  value,
  onChange,
  onSubmit,
  submitLabel,
  busy = false,
  serverErrors = {},
  showExamples = false,
  canSubmit,
  hint,
}: Props) {
  const id = useId();
  const [touched, setTouched] = useState<Partial<Record<keyof PlanInput, boolean>>>({});

  const cleaned: PlanInput = { offer: cleanText(value.offer), channel: cleanText(value.channel) };
  const errors = { offer: checkField(cleaned.offer), channel: checkField(cleaned.channel) };
  const valid = !errors.offer && !errors.channel && (canSubmit?.(cleaned) ?? true);

  return (
    <form
      className="flex flex-col gap-5"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setTouched({ offer: true, channel: true });
        if (valid && !busy) onSubmit(cleaned);
      }}
    >
      {FIELDS.map((field) => {
        const text = value[field.key];
        const fieldId = `${id}-${field.key}`;
        const errorId = `${fieldId}-error`;
        // Show the local message once the field has been left, or right away when it's over the limit.
        const local = errors[field.key];
        const showLocal = local && (touched[field.key] || local === "too_long");
        const message = serverErrors[field.key] ?? (showLocal ? local : null);
        return (
          <div key={field.key} className="flex flex-col gap-2">
            <Label htmlFor={fieldId} className="text-base font-semibold">
              {field.label}
            </Label>
            <Textarea
              id={fieldId}
              name={field.key}
              value={text}
              placeholder={field.placeholder}
              rows={3}
              className="min-h-24 bg-background text-base md:text-base"
              aria-invalid={message ? true : undefined}
              aria-describedby={message ? errorId : undefined}
              onChange={(e) => onChange({ ...value, [field.key]: e.target.value })}
              onBlur={() => setTouched((t) => ({ ...t, [field.key]: true }))}
            />
            <div className="flex min-h-5 justify-between gap-4 text-sm">
              <p id={errorId} className="text-destructive" role={message ? "alert" : undefined}>
                {message ? MESSAGES[message] : null}
              </p>
              {text.length >= COUNT_FROM ? (
                <p
                  className={text.length > FIELD_MAX_CHARS ? "text-destructive" : "text-muted-foreground"}
                  aria-live="polite"
                >
                  {text.length}/{FIELD_MAX_CHARS}
                </p>
              ) : null}
            </div>
          </div>
        );
      })}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button type="submit" size="lg" className="h-12 px-6 text-base" disabled={!valid || busy}>
          {busy ? "Reading your plan…" : submitLabel}
        </Button>
        {showExamples ? <ExamplePicker onPick={(ex) => onChange({ offer: ex.offer, channel: ex.channel })} /> : null}
      </div>
      {hint ? <div className="text-sm text-muted-foreground">{hint}</div> : null}
    </form>
  );
}
