"use client";

import { useEffect, useState } from "react";
import { EmailCodeForm } from "@/components/email-code-form";
import { PaywallModal } from "@/components/paywall-modal";
import { Button } from "@/components/ui/button";
import { currentAccount, sendUpgradeCode } from "@/lib/auth";
import type { PaywallTrigger } from "@/lib/limits";
import type { ScoreChange } from "@/lib/scores";
import { createClient } from "@/lib/supabase/client";
import { identify, track } from "@/lib/analytics";

/**
 * The paywall with its two steps wired up (spec 3.4):
 * 1. account: email + 6-digit code (skipped when already signed in);
 * 2. pay: Stripe Checkout. If the account turns out to be Pro already, `onPro` runs the
 *    blocked action instead.
 */
export function PaywallFlow({
  trigger,
  planId,
  changes,
  fromN,
  onClose,
  onPro,
  beforeCheckout,
}: {
  trigger: PaywallTrigger;
  planId: string | null;
  changes?: ScoreChange[] | null;
  fromN?: number;
  onClose: () => void;
  onPro: () => void;
  /** Saves anything not yet on the server (the landing page's typed text) before leaving. */
  beforeCheckout?: () => void;
}) {
  const [email, setEmail] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  useEffect(() => {
    track("paywall_viewed", { trigger });
    let live = true;
    currentAccount().then((account) => {
      if (!live) return;
      if (account && !account.isAnonymous) setEmail(account.email);
      setChecked(true);
    });
    return () => {
      live = false;
    };
  }, [trigger]);

  async function afterSignIn(address: string) {
    setEmail(address);
    const { data: who } = await createClient().auth.getUser();
    if (who.user) identify(who.user.id);
    track("signup_completed", { method: "email" });
    const { data } = await createClient().from("profiles").select("is_pro").maybeSingle();
    if (data?.is_pro) onPro();
  }

  async function upgrade() {
    setPaying(true);
    setPayError(null);
    beforeCheckout?.();
    const res = await fetch("/api/stripe/checkout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ planId }),
    }).catch(() => null);
    const body = (await res?.json().catch(() => ({}))) as { url?: string; error?: string } | undefined;
    if (res?.ok && body?.url) {
      track("checkout_started", {});
      window.location.assign(body.url);
      return;
    }
    setPaying(false);
    if (body?.error === "already_pro") return onPro();
    setPayError(
      body?.error === "not_configured"
        ? "Payments aren't switched on yet. Try again later."
        : "Couldn't open checkout. Try again in a moment.",
    );
  }

  return (
    <PaywallModal
      open
      onOpenChange={(open) => !open && onClose()}
      trigger={trigger}
      changes={changes}
      fromN={fromN}
      account={
        !checked ? (
          <p className="text-sm text-muted-foreground">Checking your account…</p>
        ) : email ? (
          <p className="text-sm" data-testid="signed-in-as">
            Signed in as <span className="font-medium">{email}</span>
          </p>
        ) : (
          <EmailCodeForm send={sendUpgradeCode} onDone={afterSignIn} submitLabel="Send code" />
        )
      }
      pay={
        <>
          <Button
            size="lg"
            className="h-11 text-base"
            disabled={!email || paying}
            onClick={() => void upgrade()}
          >
            {paying ? "Opening checkout…" : "Upgrade to Pro"}
          </Button>
          {!email ? <p className="text-xs text-muted-foreground">Add your email first, so your plans stay yours.</p> : null}
          {payError ? (
            <p role="alert" className="text-sm text-destructive">
              {payError}
            </p>
          ) : null}
        </>
      }
    />
  );
}
