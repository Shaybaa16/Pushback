"use client";

import { Copy, Lock, Printer } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState, useTransition } from "react";
import { CritiqueErrorView, CritiqueSkeleton } from "@/components/critique-states";
import { CritiqueView } from "@/components/critique-view";
import { PaywallFlow } from "@/components/paywall-flow";
import { PlanForm } from "@/components/plan-form";
import { ScoreDeltaStrip } from "@/components/score-delta-strip";
import { Toast } from "@/components/toast";
import { Button, buttonVariants } from "@/components/ui/button";
import { VersionSwitcher } from "@/components/version-switcher";
import { matchExample } from "@/content/examples";
import type { Critique } from "@/lib/ai/schema";
import { track } from "@/lib/analytics";
import { requestCritique, type CritiqueFailure } from "@/lib/api-client";
import { critiqueMarkdown } from "@/lib/export";
import type { FieldError, PlanInput } from "@/lib/input";
import { freeRescoresLeft, type PaywallTrigger } from "@/lib/limits";
import type { PlanWithVersions } from "@/lib/plans";
import { scoreChanges, type ScoreSet } from "@/lib/scores";
import type { CheckoutReturn } from "@/lib/use-checkout-return";
import { CheckoutReturnWatcher } from "@/components/checkout-return";

function scoresOf(c: Critique): ScoreSet {
  return { icp: c.scores.icp.score, channel: c.scores.channel.score, offer: c.scores.offer.score };
}

const PENDING_POLL_MS = 2_000;
/** A version still `pending` after this long was cut off (for example a closed tab); offer a retry. */
const PENDING_GIVE_UP_MS = 60_000;

/** What the paywall interrupted, so it can run once the founder is Pro (spec 3.4, 3.5). */
type Blocked = "rescore" | "markdown" | "print" | null;

/** The plan page (spec 3.2–3.5, 3.7): the critique, the plan, re-score, paywall, export. */
export function PlanView({ plan, isPro = false }: { plan: PlanWithVersions; isPro?: boolean }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<CritiqueFailure | null>(null);
  const [serverErrors, setServerErrors] = useState<Partial<Record<keyof PlanInput, FieldError>>>({});
  const [stale, setStale] = useState(false);
  /** An older critique picked in the version switcher; null = the latest. */
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [paywall, setPaywall] = useState<PaywallTrigger | null>(null);
  const [pro, setPro] = useState(isPro);
  const [toast, setToast] = useState<{ message: string; tone?: "success" } | null>(null);
  const blocked = useRef<Blocked>(null);
  const topRef = useRef<HTMLDivElement>(null);

  const latest = plan.versions.at(-1);
  const latestText: PlanInput = latest
    ? { offer: latest.offer_text, channel: latest.channel_text }
    : { offer: "", channel: "" };
  const [draft, setDraft] = useState<PlanInput>({
    offer: plan.draft_offer ?? latestText.offer,
    channel: plan.draft_channel ?? latestText.channel,
  });
  const changed = draft.offer !== latestText.offer || draft.channel !== latestText.channel;

  // A version left `pending` (the page was reloaded mid-critique): check again until it lands.
  const waiting = latest?.status === "pending" && !stale;
  useEffect(() => {
    if (latest?.status !== "pending") return;
    const poll = window.setInterval(() => router.refresh(), PENDING_POLL_MS);
    const giveUp = window.setTimeout(() => {
      window.clearInterval(poll);
      setStale(true);
    }, PENDING_GIVE_UP_MS);
    return () => {
      window.clearInterval(poll);
      window.clearTimeout(giveUp);
    };
  }, [latest?.id, latest?.status, router]);

  // Finished critiques, oldest first: the switcher lists them, the strip compares neighbours (spec 3.3).
  const done = plan.versions.filter((v) => v.status === "done" && v.critique);
  const picked = done.find((v) => v.id === selectedId);
  const shown = picked ?? (latest?.status === "done" ? latest : undefined);
  const before = shown ? done[done.findIndex((v) => v.id === shown.id) - 1] : undefined;
  const changes =
    shown?.critique && before?.critique ? scoreChanges(scoresOf(before.critique), scoresOf(shown.critique)) : null;

  // The paywall shows the founder's own change so far: their first own critique against the latest.
  const ownDone = done.filter((v) => !v.is_example);
  const firstOwn = ownDone[0];
  const lastOwn = ownDone.at(-1);
  const ownChanges =
    firstOwn && lastOwn && firstOwn !== lastOwn ? scoreChanges(scoresOf(firstOwn.critique!), scoresOf(lastOwn.critique!)) : null;

  function submit(text: PlanInput) {
    setServerErrors({});
    setError(null);
    setSelectedId(null);
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    const isExample = matchExample(text) !== null;
    track("critique_requested", { version_n: (latest?.n ?? 0) + 1, is_example: isExample, is_pro: pro });
    if (latest) track("revision_submitted", { version_n: latest.n + 1 });
    startTransition(async () => {
      const outcome = await requestCritique(text, plan.id);
      startTransition(() => {
        if (!outcome.ok && outcome.error.kind === "invalid_input") {
          setServerErrors(outcome.error.fields);
          return;
        }
        if (!outcome.ok && outcome.error.kind === "paywall") {
          // The server kept the edit as a draft (spec 3.4); the critique on screen stays.
          blocked.current = "rescore";
          setPaywall(outcome.error.trigger);
          router.refresh();
          return;
        }
        if (outcome.ok) {
          const d = outcome.data;
          track("critique_viewed", {
            version_n: d.n,
            is_example: d.isExample,
            ms_to_first_token: d.msTotal,
            ms_total: d.msTotal,
            model: d.model,
          });
        } else {
          setError(outcome.error);
        }
        setStale(false);
        router.refresh();
      });
    });
  }

  const shownText: PlanInput = shown ? { offer: shown.offer_text, channel: shown.channel_text } : latestText;

  async function copyMarkdown() {
    if (!shown?.critique) return;
    const md = critiqueMarkdown(plan.title, shown.n, shownText, shown.critique);
    try {
      await navigator.clipboard.writeText(md);
      track("export_used", { kind: "markdown" });
      setToast({ message: "Copied as Markdown" });
    } catch {
      setToast({ message: "Couldn't copy. Your browser blocked the clipboard." });
    }
  }

  function openPrint() {
    track("export_used", { kind: "print" });
    window.open(`/p/${plan.id}/print${shown ? `?v=${shown.n}` : ""}`, "_blank", "noopener");
  }

  function exportAction(kind: "markdown" | "print") {
    if (!pro) {
      blocked.current = kind;
      setPaywall("export");
      return;
    }
    if (kind === "markdown") void copyMarkdown();
    else openPrint();
  }

  // Became Pro (signed in to a Pro account, or back from Stripe): run what was blocked.
  const becamePro = useCallback(() => {
    setPro(true);
    setPaywall(null);
    const action = blocked.current;
    blocked.current = null;
    // Still on the page (signed in to a Pro account): the click is recent, so run the export.
    // Back from Stripe the browser blocks copying and new tabs without a click, so say it's unlocked.
    if (action === "markdown") void copyMarkdown();
    else if (action === "print") openPrint();
    else if (changed) submit(draft); // the blocked re-score, with the saved draft (spec 3.5)
    setToast({
      message: action || changed ? "You're Pro. Thanks!" : "You're Pro. Export and unlimited re-scores are unlocked.",
      tone: "success",
    });
    router.refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reads the latest draft at call time
  }, [changed, draft]);

  const [checkoutState, setCheckoutState] = useState<CheckoutReturn["state"]>("none");
  const retryConfirm = useRef<(() => void) | null>(null);
  const onCheckoutStatus = useCallback((s: CheckoutReturn) => {
    setCheckoutState(s.state);
    if (s.state === "cancelled") {
      // Back from a cancelled checkout: the paywall opens again (spec 3.5).
      blocked.current = "rescore";
      setPaywall("rescore");
    }
  }, []);

  // Free-user hint (spec 3.2), from the same numbers as the free rules.
  const ownVersions = plan.versions.filter((v) => !v.is_example && v.status !== "failed").length;
  const rescoresLeft = freeRescoresLeft(ownVersions);
  const hint = pro
    ? null
    : matchExample(draft)
      ? "Edit it to make it yours, then re-score."
      : rescoresLeft > 0
        ? `${rescoresLeft} free re-score${rescoresLeft === 1 ? "" : "s"} left.`
        : "Next re-score is Pro.";

  let top: React.ReactNode;
  if (isPending || waiting || checkoutState === "confirming") {
    top = <CritiqueSkeleton />;
  } else if (error && error.kind !== "not_found") {
    top = <CritiqueErrorView error={error} saved onRetry={() => submit(latestText)} />;
  } else if (shown?.critique) {
    top = (
      <div className="flex flex-col gap-8">
        {done.length > 1 ? (
          <VersionSwitcher versions={done} selected={shown.id} onSelect={(id) => setSelectedId(id)} />
        ) : null}
        {changes && before ? <ScoreDeltaStrip changes={changes} fromN={before.n} /> : null}
        <CritiqueView key={shown.id} critique={shown.critique} />
        <div className="flex flex-wrap gap-2" aria-label="Export">
          <Button variant="outline" onClick={() => exportAction("markdown")}>
            {pro ? <Copy aria-hidden /> : <Lock aria-hidden />}
            Copy as Markdown
            {pro ? null : <span className="sr-only">(Pro)</span>}
          </Button>
          <Button variant="outline" onClick={() => exportAction("print")}>
            {pro ? <Printer aria-hidden /> : <Lock aria-hidden />}
            Print view
            {pro ? null : <span className="sr-only">(Pro)</span>}
          </Button>
        </div>
      </div>
    );
  } else {
    // Failed, or pending for too long.
    top = <CritiqueErrorView error={{ kind: "failed" }} saved onRetry={() => submit(latestText)} />;
  }

  return (
    <div ref={topRef} className="flex scroll-mt-6 flex-col gap-12">
      <Suspense fallback={null}>
        <CheckoutReturnWatcher
          path={`/p/${plan.id}`}
          onPro={becamePro}
          onStatus={onCheckoutStatus}
          retryRef={retryConfirm}
        />
      </Suspense>
      {paywall ? (
        <PaywallFlow
          trigger={paywall}
          planId={plan.id}
          changes={ownChanges}
          fromN={firstOwn?.n}
          onClose={() => {
            blocked.current = null;
            setPaywall(null);
          }}
          onPro={becamePro}
        />
      ) : null}
      {checkoutState === "finishing" ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border bg-accent-soft p-4 text-sm">
          <span>Payment received, finishing setup…</span>
          <Button size="sm" variant="outline" onClick={() => retryConfirm.current?.()}>
            Retry
          </Button>
        </div>
      ) : null}
      {toast ? <Toast message={toast.message} tone={toast.tone} onDone={() => setToast(null)} /> : null}

      <div className="-mb-6 flex flex-col gap-1">
        <p className="text-xs font-medium text-muted-foreground">
          {pro ? (
            <Link href="/plans" className="hover:text-foreground">
              My plans
            </Link>
          ) : (
            "Your plan"
          )}
          {shown ? <> · v{shown.n}</> : null}
        </p>
        <h1 className="truncate text-base font-semibold" title={plan.title}>
          {plan.title}
        </h1>
      </div>

      {top}

      <section className="flex flex-col gap-5 border-t pt-10" aria-labelledby="revise-heading">
        <div className="flex flex-col gap-1">
          <h2 id="revise-heading" className="text-xl font-bold tracking-tight">
            Your plan
          </h2>
          <p className="text-sm text-muted-foreground">Sharpen it, then re-score it.</p>
        </div>
        <div className="rounded-2xl border bg-card p-5 shadow-xs sm:p-7">
        <PlanForm
          value={draft}
          onChange={(v) => {
            setDraft(v);
            setServerErrors({});
          }}
          onSubmit={submit}
          submitLabel="Revise and re-score"
          busy={isPending}
          serverErrors={serverErrors}
          canSubmit={(p) => p.offer !== latestText.offer || p.channel !== latestText.channel}
          hint={hint}
        />
        </div>
        <div>
          <Link href="/" className={buttonVariants({ variant: "link", className: "px-0" })}>
            Start a different plan
          </Link>
        </div>
      </section>
    </div>
  );
}
