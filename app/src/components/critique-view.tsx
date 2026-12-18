"use client";

import { useEffect, useState } from "react";
import { ScoreCard, SCORE_LABELS } from "@/components/score-card";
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

function Section({ title, children, testId }: { title: string; children: React.ReactNode; testId: string }) {
  return (
    <section className="flex animate-in flex-col gap-3 duration-300 fade-in slide-in-from-bottom-1" data-testid={testId}>
      <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">{title}</h3>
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
        <p className="text-2xl leading-snug font-bold tracking-tight text-balance sm:text-3xl">{verdict}</p>
      </Section>

      {shown >= 2 ? (
        <Section title="Riskiest assumption" testId="riskiest-assumption">
          <div className="rounded-xl border-l-4 border-primary bg-accent-soft/60 p-4">
            <p className="font-semibold">{risk.assumption}</p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{risk.why_it_matters}</p>
          </div>
        </Section>
      ) : null}

      {shown >= 3 ? (
        <Section title="Scores" testId="scores">
          <div className="grid gap-3 sm:grid-cols-3">
            {(["icp", "channel", "offer"] as const).map((k) => (
              <ScoreCard key={k} label={SCORE_LABELS[k]} score={scores[k].score} reason={scores[k].reason} />
            ))}
          </div>
        </Section>
      ) : null}

      {shown >= 4 ? (
        <Section title="3 questions you can't answer yet" testId="questions">
          <ol className="flex flex-col gap-2">
            {questions.map((q, i) => (
              <li key={i} className="flex gap-3 rounded-lg border bg-card p-3 text-sm leading-relaxed">
                <span className="font-bold text-primary tabular-nums">{i + 1}</span>
                <span>{q}</span>
              </li>
            ))}
          </ol>
        </Section>
      ) : null}

      {shown >= 5 ? (
        <Section title="Your test for this week" testId="test-this-week">
          <div className="flex flex-col gap-3 rounded-xl border bg-card p-4">
            <p className="leading-relaxed font-medium">{test.action}</p>
            <dl className="grid gap-2 text-sm sm:grid-cols-[auto_1fr] sm:gap-x-4">
              <dt className="font-semibold">Time needed</dt>
              <dd className="text-muted-foreground">{test.time_needed}</dd>
              <dt className="font-semibold">It passes if</dt>
              <dd className="text-muted-foreground">{test.pass_signal}</dd>
            </dl>
          </div>
        </Section>
      ) : null}
    </article>
  );
}
