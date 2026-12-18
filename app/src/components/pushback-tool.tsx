"use client";

import { useRouter } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState, useTransition } from "react";
import { CheckoutReturnWatcher } from "@/components/checkout-return";
import { CritiqueErrorView, CritiqueSkeleton } from "@/components/critique-states";
import { PaywallFlow } from "@/components/paywall-flow";
import { PlanForm } from "@/components/plan-form";
import { Toast } from "@/components/toast";
import { matchExample } from "@/content/examples";
import { referrerDomain, track } from "@/lib/analytics";
import { requestCritique, type CritiqueFailure } from "@/lib/api-client";
import type { FieldError, PlanInput } from "@/lib/input";
import type { PaywallTrigger } from "@/lib/limits";
import type { CheckoutReturn } from "@/lib/use-checkout-return";

/** The typed plan, kept in this tab across the trip to Stripe (never sent anywhere). */
const DRAFT_KEY = "pushback:new-plan";

function readDraft(): PlanInput | null {
  try {
    const raw = window.sessionStorage.getItem(DRAFT_KEY);
    const v = raw ? (JSON.parse(raw) as PlanInput) : null;
    return v && typeof v.offer === "string" && typeof v.channel === "string" ? v : null;
  } catch {
    return null;
  }
}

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
  const [checkoutState, setCheckoutState] = useState<CheckoutReturn["state"]>("none");
  const [toast, setToast] = useState<string | null>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const draftRef = useRef(draft);

  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  // Back from Stripe (or a reload): bring the typed plan back.
  useEffect(() => {
    track("landing_viewed", { referrer_domain: referrerDomain() });
    const saved = readDraft();
    // Restoring from sessionStorage can only happen after mount (it's not available on the server).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved) setDraft(saved);
  }, []);

  function submit(plan: PlanInput) {
    setServerErrors({});
    setError(null);
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    track("critique_requested", { version_n: 1, is_example: matchExample(plan) !== null, is_pro: false });
    startTransition(async () => {
      const outcome = await requestCritique(plan);
      // A plan saved before the AI failed opens on its own page, with Retry there.
      const planId = outcome.ok ? outcome.data.planId : outcome.error.planId;
      startTransition(() => {
        if (!outcome.ok && outcome.error.kind === "paywall") {
          setPaywall(outcome.error.trigger);
        } else if (planId) {
          window.sessionStorage.removeItem(DRAFT_KEY);
          router.push(`/p/${planId}`);
        } else if (!outcome.ok && outcome.error.kind === "invalid_input") {
          setServerErrors(outcome.error.fields);
        } else if (!outcome.ok) {
          setError({ failure: outcome.error, plan });
        }
      });
    });
  }

  const becamePro = useCallback(() => {
    setPaywall(null);
    setToast("You're Pro. Thanks!");
    const plan = draftRef.current;
    if (plan.offer && plan.channel) submit(plan); // the blocked new plan (spec 3.5)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- submit reads only refs and setters
  }, []);

  const onCheckoutStatus = useCallback((s: CheckoutReturn) => {
    setCheckoutState(s.state);
    if (s.state === "cancelled") setPaywall("new_plan");
  }, []);

  const watcher = (
    <Suspense fallback={null}>
      <CheckoutReturnWatcher path="/" onPro={becamePro} onStatus={onCheckoutStatus} />
    </Suspense>
  );

  if (isPending || checkoutState === "confirming") {
    return (
      <div ref={topRef} className="scroll-mt-6">
        {watcher}
        <CritiqueSkeleton />
      </div>
    );
  }

  return (
    <div ref={topRef} className="flex scroll-mt-6 flex-col gap-10">
      {watcher}
      {toast ? <Toast message={toast} tone="success" onDone={() => setToast(null)} /> : null}
      {paywall ? (
        <PaywallFlow
          trigger={paywall}
          planId={null}
          onClose={() => setPaywall(null)}
          onPro={becamePro}
          beforeCheckout={() => window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draftRef.current))}
        />
      ) : null}
      <div className="flex flex-col gap-4">
        <p className="w-fit rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground shadow-xs">
          For pre-revenue founders · <span className="text-foreground">free to try, no sign-up</span>
        </p>
        <h1 className="text-4xl leading-[1.05] font-bold tracking-tight text-balance sm:text-[3.4rem]">
          Your <span className="whitespace-nowrap">go-to-market</span> plan,{" "}
          <span className="whitespace-nowrap">pressure-tested.</span>
        </h1>
        <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
          Write it in two sentences. Get the pushback a sharp advisor would give you, not the agreeable
          advice AI usually gives.
        </p>
      </div>
      {checkoutState === "finishing" ? (
        <p role="alert" className="rounded-xl border bg-accent-soft p-4 text-sm">
          Payment received, finishing setup… Reload in a moment if Pro doesn&apos;t switch on.
        </p>
      ) : null}
      {error ? <CritiqueErrorView error={error.failure} onRetry={() => submit(error.plan)} /> : null}
      <div className="rounded-2xl border bg-card p-5 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_8px_24px_-12px_rgb(0_0_0/0.12)] sm:p-7">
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
    </div>
  );
}
