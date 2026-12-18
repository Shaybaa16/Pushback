"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { CritiqueErrorView, CritiqueSkeleton } from "@/components/critique-states";
import { PlanForm } from "@/components/plan-form";
import { requestCritique, type CritiqueFailure } from "@/lib/api-client";
import type { FieldError, PlanInput } from "@/lib/input";
import type { PaywallTrigger } from "@/lib/limits";
import { PaywallModal } from "@/components/paywall-modal";

/**
 * The tool on the landing page (spec 3.1). Requesting a critique creates the plan and its
 * first version, then sends the visitor to /p/[planId], where the critique shows (spec 3.2).
 */
export function PushbackTool() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [draft, setDraft] = useState<PlanInput>({ offer: "", channel: "" });
  const [error, setError] = useState<{ failure: CritiqueFailure; plan: PlanInput } | null>(null);
  const [serverErrors, setServerErrors] = useState<Partial<Record<keyof PlanInput, FieldError>>>({});
  const [paywall, setPaywall] = useState<PaywallTrigger | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  function submit(plan: PlanInput) {
    setServerErrors({});
    setError(null);
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    startTransition(async () => {
      const outcome = await requestCritique(plan);
      // A plan saved before the AI failed opens on its own page, with Retry there.
      const planId = outcome.ok ? outcome.data.planId : outcome.error.planId;
      startTransition(() => {
        if (!outcome.ok && outcome.error.kind === "paywall") {
          setPaywall(outcome.error.trigger);
        } else if (planId) {
          router.push(`/p/${planId}`);
        } else if (!outcome.ok && outcome.error.kind === "invalid_input") {
          setServerErrors(outcome.error.fields);
        } else if (!outcome.ok) {
          setError({ failure: outcome.error, plan });
        }
      });
    });
  }

  if (isPending) {
    return (
      <div ref={topRef} className="scroll-mt-6">
        <CritiqueSkeleton />
      </div>
    );
  }

  return (
    <div ref={topRef} className="flex scroll-mt-6 flex-col gap-10">
      {paywall ? (
        <PaywallModal open onOpenChange={(open) => !open && setPaywall(null)} trigger={paywall} />
      ) : null}
      <div className="flex flex-col gap-4">
        <h1 className="text-4xl leading-[1.05] font-bold tracking-tight text-balance sm:text-5xl">
          Your <span className="whitespace-nowrap">go-to-market</span> plan, pressure-tested.
        </h1>
        <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
          Write it in two sentences. Get the pushback a sharp advisor would give you, not the agreeable
          advice AI usually gives.
        </p>
      </div>
      {error ? <CritiqueErrorView error={error.failure} onRetry={() => submit(error.plan)} /> : null}
      <PlanForm
        value={draft}
        onChange={(v) => {
          setDraft(v);
          setServerErrors({});
        }}
        onSubmit={submit}
        submitLabel="Pressure-test my plan"
        serverErrors={serverErrors}
        showExamples
        hint="Your plan is saved so you can revise it. It's never shared."
      />
    </div>
  );
}
