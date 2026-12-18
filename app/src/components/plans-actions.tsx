"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PaywallFlow } from "@/components/paywall-flow";
import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/auth";

/** "Manage subscription": opens the Stripe Customer Portal (spec 3.6). */
export function ManageSubscriptionButton() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-start gap-1">
      <Button
        variant="outline"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          const res = await fetch("/api/stripe/portal", { method: "POST" }).catch(() => null);
          const body = (await res?.json().catch(() => ({}))) as { url?: string } | undefined;
          if (body?.url) return window.location.assign(body.url);
          setBusy(false);
          setError("Couldn't open the subscription page. Try again in a moment.");
        }}
      >
        {busy ? "Opening…" : "Manage subscription"}
      </Button>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** For a signed-in user who isn't Pro (spec 3.6). */
export function UpgradeBanner() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-primary/25 bg-accent-soft p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col gap-1">
        <p className="font-semibold">Go Pro to keep sharpening.</p>
        <p className="text-sm text-muted-foreground">Unlimited plans and re-scores, every version saved, and export.</p>
      </div>
      <Button size="lg" onClick={() => setOpen(true)}>
        Upgrade to Pro
      </Button>
      {open ? (
        <PaywallFlow
          trigger="new_plan"
          planId={null}
          onClose={() => setOpen(false)}
          onPro={() => {
            setOpen(false);
            router.refresh();
          }}
        />
      ) : null}
    </div>
  );
}

export function SignOutButton() {
  const router = useRouter();
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={async () => {
        await signOut();
        router.push("/");
        router.refresh();
      }}
    >
      Sign out
    </Button>
  );
}
