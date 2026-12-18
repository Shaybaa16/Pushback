"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { CritiqueErrorView, CritiqueSkeleton } from "@/components/critique-states";
import { CritiqueView } from "@/components/critique-view";
import { PlanForm } from "@/components/plan-form";
import { buttonVariants } from "@/components/ui/button";
import { matchExample } from "@/content/examples";
import { requestCritique, type CritiqueFailure } from "@/lib/api-client";
import type { FieldError, PlanInput } from "@/lib/input";
import { freeRescoresLeft, type PaywallTrigger } from "@/lib/limits";
import { PaywallModal } from "@/components/paywall-modal";
import type { PlanWithVersions } from "@/lib/plans";
import { scoreChanges, type ScoreSet } from "@/lib/scores";
import type { Critique } from "@/lib/ai/schema";
import { ScoreDeltaStrip } from "@/components/score-delta-strip";
import { VersionSwitcher } from "@/components/version-switcher";
import Link from "next/link";

function scoresOf(c: Critique): ScoreSet {
  return { icp: c.scores.icp.score, channel: c.scores.channel.score, offer: c.scores.offer.score };
}

const PENDING_POLL_MS = 2_000;
/** A version still `pending` after this long was cut off (for example a closed tab); offer a retry. */
const PENDING_GIVE_UP_MS = 60_000;

/** The plan page (spec 3.2): the latest critique, then the plan, editable, with re-score. */
export function PlanView({ plan, isPro = false }: { plan: PlanWithVersions; isPro?: boolean }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<CritiqueFailure | null>(null);
  const [serverErrors, setServerErrors] = useState<Partial<Record<keyof PlanInput, FieldError>>>({});
  const [stale, setStale] = useState(false);
  /** An older critique picked in the version switcher; null = the latest. */
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [paywall, setPaywall] = useState<PaywallTrigger | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  const latest = plan.versions.at(-1);
  const latestText: PlanInput = latest
    ? { offer: latest.offer_text, channel: latest.channel_text }
    : { offer: "", channel: "" };
  const [draft, setDraft] = useState<PlanInput>({
    offer: plan.draft_offer ?? latestText.offer,
    channel: plan.draft_channel ?? latestText.channel,
  });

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

  function submit(text: PlanInput) {
    setServerErrors({});
    setError(null);
    setSelectedId(null);
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    startTransition(async () => {
      const outcome = await requestCritique(text, plan.id);
      startTransition(() => {
        if (!outcome.ok && outcome.error.kind === "invalid_input") {
          setServerErrors(outcome.error.fields);
          return;
        }
        if (!outcome.ok && outcome.error.kind === "paywall") {
          // The server kept the edit as a draft (spec 3.4); the critique on screen stays.
          setPaywall(outcome.error.trigger);
          router.refresh();
          return;
        }
        if (!outcome.ok) setError(outcome.error);
        setStale(false);
        router.refresh();
      });
    });
  }

  // Free-user hint (spec 3.2), from the same numbers as the free rules.
  const ownVersions = plan.versions.filter((v) => !v.is_example && v.status !== "failed").length;
  const rescoresLeft = freeRescoresLeft(ownVersions);
  const hint = isPro
    ? null
    : matchExample(draft)
      ? "Edit it to make it yours, then re-score."
      : rescoresLeft > 0
        ? `${rescoresLeft} free re-score${rescoresLeft === 1 ? "" : "s"} left.`
        : "Next re-score is Pro.";

  // The paywall shows the founder's own change so far: their first own critique against the latest.
  const ownDone = plan.versions.filter((v) => !v.is_example && v.status === "done" && v.critique);
  const firstOwn = ownDone[0];
  const lastOwn = ownDone.at(-1);
  const ownChanges =
    firstOwn && lastOwn && firstOwn !== lastOwn
      ? scoreChanges(scoresOf(firstOwn.critique!), scoresOf(lastOwn.critique!))
      : null;

  // Finished critiques, oldest first: the switcher lists them, the strip compares neighbours (spec 3.3).
  const done = plan.versions.filter((v) => v.status === "done" && v.critique);
  const picked = done.find((v) => v.id === selectedId);
  const shown = picked ?? (latest?.status === "done" ? latest : undefined);
  const before = shown ? done[done.findIndex((v) => v.id === shown.id) - 1] : undefined;
  const changes =
    shown?.critique && before?.critique ? scoreChanges(scoresOf(before.critique), scoresOf(shown.critique)) : null;

  let top: React.ReactNode;
  if (isPending || waiting) {
    top = <CritiqueSkeleton />;
  } else if (error && error.kind !== "not_found") {
    top = <CritiqueErrorView error={error} onRetry={() => submit(latestText)} />;
  } else if (shown?.critique) {
    top = (
      <div className="flex flex-col gap-8">
        {done.length > 1 ? (
          <VersionSwitcher versions={done} selected={shown.id} onSelect={(id) => setSelectedId(id)} />
        ) : null}
        {changes && before ? <ScoreDeltaStrip changes={changes} fromN={before.n} /> : null}
        <CritiqueView key={shown.id} critique={shown.critique} />
      </div>
    );
  } else {
    // Failed, or pending for too long.
    top = <CritiqueErrorView error={{ kind: "failed" }} onRetry={() => submit(latestText)} />;
  }

  return (
    <div ref={topRef} className="flex scroll-mt-6 flex-col gap-12">
      {paywall ? (
        <PaywallModal
          open
          onOpenChange={(open) => !open && setPaywall(null)}
          trigger={paywall}
          changes={ownChanges}
          fromN={firstOwn?.n}
        />
      ) : null}
      {top}

      <section className="flex flex-col gap-5 border-t pt-10" aria-labelledby="revise-heading">
        <div className="flex flex-col gap-1">
          <h2 id="revise-heading" className="text-xl font-bold tracking-tight">
            Your plan
          </h2>
          <p className="text-sm text-muted-foreground">Sharpen it, then re-score it.</p>
        </div>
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
        <div>
          <Link href="/" className={buttonVariants({ variant: "link", className: "px-0" })}>
            Start a different plan
          </Link>
        </div>
      </section>
    </div>
  );
}
