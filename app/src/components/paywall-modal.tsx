"use client";

import { ScoreDeltaStrip } from "@/components/score-delta-strip";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PRO_PRICE_USD, type PaywallTrigger } from "@/lib/limits";
import type { ScoreChange } from "@/lib/scores";

const TITLES: Record<PaywallTrigger, string> = {
  rescore: "Keep sharpening this plan.",
  new_plan: "Pro lets you test every plan.",
  export: "Take your plan with you.",
};

const UNLOCKS = [
  "Unlimited plans and re-scores",
  "Every version saved, with a score trend",
  "Export as Markdown or a print view",
];

/**
 * The paywall (spec 3.4). Opens when a free user hits a rule in spec 6.1. Their edited text
 * is already saved as a draft by the server, so "Not now" loses nothing.
 * `account` is step 1 (email code, plan step 9); `pay` is step 2 (Stripe, plan step 10).
 */
export function PaywallModal({
  open,
  onOpenChange,
  trigger,
  changes,
  fromN,
  account,
  pay,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: PaywallTrigger;
  /** The founder's own score change so far, when there is one. */
  changes?: ScoreChange[] | null;
  fromN?: number;
  account?: React.ReactNode;
  pay?: React.ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg" data-testid="paywall">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold tracking-tight">{TITLES[trigger]}</DialogTitle>
          <DialogDescription>
            Your edit is saved. Pro unlocks the rest.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-5">
          {changes && fromN ? <ScoreDeltaStrip changes={changes} fromN={fromN} /> : null}

          <ul className="flex flex-col gap-2 text-sm">
            {UNLOCKS.map((u) => (
              <li key={u} className="flex gap-2">
                <span className="text-primary" aria-hidden>
                  ✓
                </span>
                {u}
              </li>
            ))}
          </ul>

          <div className="rounded-xl bg-accent-soft p-4">
            <p className="text-lg font-bold">
              ${PRO_PRICE_USD}/month, cancel anytime.
            </p>
            <p className="text-sm text-muted-foreground">An hour with an advisor costs $150+.</p>
          </div>

          <section aria-label="Step 1: your account" className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold">1. Your account</h3>
            {account ?? <p className="text-sm text-muted-foreground">Sign-up opens shortly.</p>}
          </section>

          <section aria-label="Step 2: pay" className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold">2. Upgrade</h3>
            {pay ?? (
              <Button size="lg" className="h-11 text-base" disabled>
                Upgrade to Pro
              </Button>
            )}
            <p className="text-xs text-muted-foreground">
              Demo mode: use card 4242 4242 4242 4242, any future date, any CVC.
            </p>
          </section>

          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Not now
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
