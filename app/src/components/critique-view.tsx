"use client";

import { CircleHelp, FlaskConical, Gauge, Sparkles, TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { ScoreCard, SCORE_LABELS } from "@/components/score-card";
import { ScoreRing } from "@/components/score-ring";
import type { Critique } from "@/lib/ai/schema";

/** The 5 parts, revealed in this order (spec 3.2). */
const SECTION_COUNT = 5;
const REVEAL_STEP_MS = 280;

/** Counts the sections to show. Give the view a new `key` per critique to restart it. */
function useReveal(): number {
  const [shown, setShown] = useState(1);
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setInterval(
      () => setShown((n) => (reduced ? SECTION_COUNT : Math.min(n + 1, SECTION_COUNT))),
      reduced ? 0 : REVEAL_STEP_MS,
    );
    const stop = window.setTimeout(() => window.clearInterval(timer), REVEAL_STEP_MS * SECTION_COUNT);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(stop);
    };
  }, []);
  return shown;
}

function Section({
  title,
  icon: Icon,
  children,
  testId,
}: {
  title: string;
  icon?: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  children: React.ReactNode;
  testId: string;
}) {
  return (
    <section className="flex animate-in flex-col gap-3 duration-300 fade-in slide-in-from-bottom-1" data-testid={testId}>
      <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        {Icon ? <Icon className="size-3.5" aria-hidden /> : null}
        {title}
      </h3>
      {children}
    </section>
  );
}

/**
 * A complete critique (spec 3.2). The server sends it whole, so the page reveals each
 * section in order, never half-written [S1].
 */
export function CritiqueView({ critique }: { critique: Critique }) {
  const shown = useReveal();
  const { verdict, riskiest_assumption: risk, scores, questions, test_this_week: test } = critique;

  return (
    <article className="flex flex-col gap-8" aria-live="polite" aria-busy={shown < SECTION_COUNT}>
      <Section title="Verdict" testId="verdict">
        <div className="flex flex-col gap-5 rounded-2xl border bg-card p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:p-6">
          <p className="text-2xl leading-snug font-bold tracking-tight text-balance sm:text-[1.75rem]">{verdict}</p>
          <div className="shrink-0 border-t pt-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6">
            <ScoreRing total={scores.icp.score + scores.channel.score + scores.offer.score} />
          </div>
        </div>
      </Section>

      {shown >= 2 ? (
        <Section title="Riskiest assumption" icon={TriangleAlert} testId="riskiest-assumption">
          <div className="rounded-xl border border-l-4 border-primary/20 border-l-primary bg-accent-soft/70 p-4 sm:p-5">
            <p className="font-semibold">{risk.assumption}</p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{risk.why_it_matters}</p>
          </div>
        </Section>
      ) : null}

      {shown >= 3 ? (
        <Section title="Scores" icon={Gauge} testId="scores">
          <div className="grid gap-3 sm:grid-cols-3">
            {(["icp", "channel", "offer"] as const).map((k) => (
              <ScoreCard key={k} label={SCORE_LABELS[k]} score={scores[k].score} reason={scores[k].reason} />
            ))}
          </div>
        </Section>
      ) : null}

      {shown >= 4 ? (
        <Section title="3 questions you can't answer yet" icon={CircleHelp} testId="questions">
          <ol className="flex flex-col gap-2">
            {questions.map((q, i) => (
              <li key={i} className="flex gap-3 rounded-xl border bg-card p-3.5 text-[15px] leading-relaxed shadow-xs">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-bold text-accent-strong tabular-nums">
                  {i + 1}
                </span>
                <span>{q}</span>
              </li>
            ))}
          </ol>
        </Section>
      ) : null}

      {shown >= 5 ? (
        <Section title="Your test for this week" icon={FlaskConical} testId="test-this-week">
          <div className="flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-xs">
            <p className="text-[17px] leading-relaxed font-semibold">{test.action}</p>
            <dl className="grid gap-2 border-t pt-4 text-sm sm:grid-cols-[auto_1fr] sm:gap-x-6">
              <dt className="font-semibold">Time needed</dt>
              <dd className="text-muted-foreground">{test.time_needed}</dd>
              <dt className="font-semibold">It passes if</dt>
              <dd className="text-muted-foreground">{test.pass_signal}</dd>
            </dl>
          </div>
        </Section>
      ) : null}

      {shown >= SECTION_COUNT ? (
        <p className="flex animate-in items-center gap-1.5 text-xs text-muted-foreground duration-500 fade-in">
          <Sparkles className="size-3.5" aria-hidden />
          Written by AI against a founder&apos;s scoring guide. It can be wrong: you know your market better.
        </p>
      ) : null}
    </article>
  );
}
