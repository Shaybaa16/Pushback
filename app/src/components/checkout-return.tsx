"use client";

import { useEffect } from "react";
import { useCheckoutReturn, type CheckoutReturn } from "@/lib/use-checkout-return";

/**
 * Renders nothing; reports the return from Stripe. Its own component so a prerendered page
 * can put the query-string read inside <Suspense>.
 */
export function CheckoutReturnWatcher({
  path,
  onPro,
  onStatus,
  retryRef,
}: {
  path: string;
  onPro: () => void;
  onStatus: (status: CheckoutReturn) => void;
  retryRef?: { current: (() => void) | null };
}) {
  const { status, retry } = useCheckoutReturn(path, onPro);
  useEffect(() => {
    onStatus(status);
  }, [status, onStatus]);
  useEffect(() => {
    if (retryRef) retryRef.current = retry;
  });
  return null;
}
