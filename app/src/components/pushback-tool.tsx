"use client";

import { useRef, useState } from "react";
import { CritiqueErrorView, CritiqueSkeleton } from "@/components/critique-states";
import { CritiqueView } from "@/components/critique-view";
import { PlanForm } from "@/components/plan-form";
import { Button } from "@/components/ui/button";
import { matchExample } from "@/content/examples";
import { requestCritique, type CritiqueFailure, type CritiqueResponse } from "@/lib/api-client";
import type { FieldError, PlanInput } from "@/lib/input";
import { FREE_RESCORES } from "@/lib/limits";

type State =
  | { phase: "idle" }
  | { phase: "loading" }
  | { phase: "done"; result: CritiqueResponse; plan: PlanInput; n: number }
  | { phase: "error"; error: CritiqueFailure; plan: PlanInput };

const EMPTY: PlanInput = { offer: "", channel: "" };

/**
 * The tool on the landing page (spec 3.1–3.2): write → critique → revise.
 * Plan step 4: no database yet. Step 5 saves plans and moves the critique to /p/[planId];
 * step 6 adds the score-change strip and the version switcher.
 */
export function PushbackTool() {
  const [draft, setDraft] = useState<PlanInput>(EMPTY);
  const [state, setState] = useState<State>({ phase: "idle" });
  const [serverErrors, setServerErrors] = useState<Partial<Record<keyof PlanInput, FieldError>>>({});
  const topRef = useRef<HTMLDivElement>(null);
  const version = state.phase === "done" ? state.n : 0;

  async function submit(plan: PlanInput) {
    setServerErrors({});
    setState({ phase: "loading" });
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    const outcome = await requestCritique(plan);
    if (outcome.ok) {
      setState({ phase: "done", result: outcome.data, plan, n: version + 1 });
    } else if (outcome.error.kind === "invalid_input") {
      setServerErrors(outcome.error.fields);
      setState({ phase: "idle" });
    } else {
      setState({ phase: "error", error: outcome.error, plan });
    }
  }

  function startOver() {
    setDraft(EMPTY);
    setServerErrors({});
    setState({ phase: "idle" });
  }

  const updateDraft = (value: PlanInput) => {
    setDraft(value);
    setServerErrors({});
  };

  return (
    <div ref={topRef} className="scroll-mt-6">
      {state.phase === "idle" ? (
        <div className="flex flex-col gap-10">
          <Hero />
          <PlanForm
            value={draft}
            onChange={updateDraft}
            onSubmit={submit}
            submitLabel="Pressure-test my plan"
            serverErrors={serverErrors}
            showExamples
            hint="Your plan is saved so you can revise it. It's never shared."
          />
        </div>
      ) : null}

      {state.phase === "loading" ? <CritiqueSkeleton /> : null}

      {state.phase === "error" ? (
        <div className="flex flex-col gap-8">
          <CritiqueErrorView error={state.error} onRetry={() => submit(state.plan)} />
          <PlanForm
            value={draft}
            onChange={updateDraft}
            onSubmit={submit}
            submitLabel="Pressure-test my plan"
            serverErrors={serverErrors}
          />
        </div>
      ) : null}

      {state.phase === "done" ? (
        <div className="flex flex-col gap-12">
          <CritiqueView key={state.n} critique={state.result.critique} />

          <section className="flex flex-col gap-5 border-t pt-10" aria-labelledby="revise-heading">
            <div className="flex flex-col gap-1">
              <h2 id="revise-heading" className="text-xl font-bold tracking-tight">
                Your plan
              </h2>
              <p className="text-sm text-muted-foreground">Sharpen it, then re-score it.</p>
            </div>
            <PlanForm
              value={draft}
              onChange={updateDraft}
              onSubmit={submit}
              submitLabel="Revise and re-score"
              serverErrors={serverErrors}
              canSubmit={(p) => p.offer !== state.plan.offer || p.channel !== state.plan.channel}
              hint={
                matchExample(draft)
                  ? "Edit it to make it yours, then re-score."
                  : `${FREE_RESCORES} free re-score${FREE_RESCORES === 1 ? "" : "s"} left.`
              }
            />
            <div>
              <Button type="button" variant="link" className="px-0" onClick={startOver}>
                Start a different plan
              </Button>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}

function Hero() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-4xl leading-[1.05] font-bold tracking-tight text-balance sm:text-5xl">
        Your <span className="whitespace-nowrap">go-to-market</span> plan, pressure-tested.
      </h1>
      <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
        Write it in two sentences. Get the pushback a sharp advisor would give you, not the agreeable
        advice AI usually gives.
      </p>
    </div>
  );
}
