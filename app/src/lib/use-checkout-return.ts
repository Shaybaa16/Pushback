"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import { createClient } from "@/lib/supabase/client";

export type CheckoutReturn =
  | { state: "none" }
  | { state: "confirming" }
  | { state: "pro" }
  | { state: "finishing" } // paid, but Pro isn't on yet: Retry
  | { state: "cancelled" };

const POLL_MS = 1_000;
const POLL_FOR_MS = 15_000;

async function isProNow(): Promise<boolean> {
  const { data } = await createClient().from("profiles").select("is_pro").maybeSingle();
  return data?.is_pro === true;
}

/**
 * Spec 3.5: back from Stripe with ?checkout=success&session_id=…, ask the confirm route to
 * switch Pro on (G9); if that fails, check is_pro every second for 15 s (the webhook may set
 * it). ?checkout=cancel → the paywall opens again. The query is removed from the URL after.
 */
export function useCheckoutReturn(path: string, onPro: () => void): { status: CheckoutReturn; retry: () => void } {
  const params = useSearchParams();
  const router = useRouter();
  const [status, setStatus] = useState<CheckoutReturn>({ state: "none" });
  const onProRef = useRef(onPro);
  useEffect(() => {
    onProRef.current = onPro;
  });
  const handled = useRef(false);
  const checkout = params.get("checkout");
  const sessionId = params.get("session_id");

  async function confirm(id: string | null) {
    setStatus({ state: "confirming" });
    if (id) {
      const res = await fetch("/api/stripe/confirm", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sessionId: id }),
      }).catch(() => null);
      const body = (await res?.json().catch(() => ({}))) as { isPro?: boolean } | undefined;
      if (body?.isPro) {
        track("checkout_completed", { via: "confirm" });
        setStatus({ state: "pro" });
        onProRef.current();
        return;
      }
    }
    // Backup: the webhook may switch Pro on in a few seconds.
    const until = Date.now() + POLL_FOR_MS;
    while (Date.now() < until) {
      if (await isProNow()) {
        track("checkout_completed", { via: "webhook" });
        setStatus({ state: "pro" });
        onProRef.current();
        return;
      }
      await new Promise((r) => setTimeout(r, POLL_MS));
    }
    setStatus({ state: "finishing" });
  }

  useEffect(() => {
    if (handled.current || !checkout) return;
    handled.current = true;
    router.replace(path, { scroll: false });
    // Reacting once to the URL Stripe sent the founder back with (an external system).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (checkout === "success") void confirm(sessionId);
    else if (checkout === "cancel") setStatus({ state: "cancelled" });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per return from Stripe
  }, [checkout]);

  return { status, retry: () => void confirm(sessionId) };
}
