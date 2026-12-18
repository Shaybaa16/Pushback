import { SiteFooter } from "@/components/site-footer";
import { formatDistanceToNowStrict } from "@/lib/dates";
import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ManageSubscriptionButton, SignOutButton, UpgradeBanner } from "@/components/plans-actions";
import { SCORE_LABELS } from "@/components/score-card";
import { ScoreSparkline } from "@/components/score-sparkline";
import { SiteHeader } from "@/components/site-header";
import { Skeleton } from "@/components/ui/skeleton";
import { buttonVariants } from "@/components/ui/button";
import { loadAccount, loadMyPlans } from "@/lib/plans";
import { SCORE_KEYS, scoreBand } from "@/lib/scores";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "My plans: Pushback", robots: { index: false } };

const BAND_DOT = { low: "bg-red-400", mid: "bg-amber-400", high: "bg-emerald-400" } as const;

/** Pro home (spec 3.6). */
export default function PlansPage() {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-5 pt-6 pb-20 sm:px-6 sm:pt-10">
        <Suspense fallback={<PlansSkeleton />}>
          <Plans />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}

function PlansSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading your plans">
      <Skeleton className="h-9 w-48" />
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-24 w-full rounded-2xl" />
      ))}
    </div>
  );
}

async function Plans() {
  await io();
  const account = await loadAccount();
  if (!account) redirect("/signin");
  const plans = await loadMyPlans();

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold tracking-tight">My plans</h1>
          <p className="text-sm text-muted-foreground">
            {account.email ? <>Signed in as {account.email}</> : "Saved in this browser"}
            {account.isPro ? (
              <span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
                Pro
              </span>
            ) : null}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {account.isPro ? <ManageSubscriptionButton /> : null}
          <Link href="/" className={buttonVariants({ size: "lg" })}>
            New plan
          </Link>
        </div>
      </div>

      {!account.isPro && !account.isAnonymous ? <UpgradeBanner /> : null}

      {plans.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed px-6 py-16 text-center">
          <p className="text-lg font-semibold">No plans yet. Write your first one.</p>
          <Link href="/" className={buttonVariants({ size: "lg" })}>
            New plan
          </Link>
        </div>
      ) : (
        <ul className="flex flex-col gap-3" data-testid="plan-list">
          {plans.map((p) => (
            <li key={p.id}>
              <Link
                href={`/p/${p.id}`}
                className="group flex flex-col gap-3 rounded-2xl border bg-card p-5 transition-colors hover:border-primary/40 hover:bg-accent-soft/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 flex-col gap-2">
                  <span className="truncate font-semibold group-hover:text-primary">{p.title}</span>
                  <span className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    {p.latest
                      ? SCORE_KEYS.map((k) => (
                          <span key={k} className="flex items-center gap-1.5">
                            <span className={cn("size-2 rounded-full", BAND_DOT[scoreBand(p.latest![k])])} aria-hidden />
                            {SCORE_LABELS[k]} <span className="font-semibold text-foreground tabular-nums">{p.latest![k]}</span>
                          </span>
                        ))
                      : "No finished critique yet"}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-4 sm:flex-col sm:items-end sm:gap-1">
                  <ScoreSparkline totals={p.totals} />
                  <span className="text-xs text-muted-foreground">
                    v{p.versionCount} · {formatDistanceToNowStrict(p.updatedAt)}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div>
        <SignOutButton />
      </div>
    </>
  );
}
