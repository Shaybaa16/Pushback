"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { CritiqueFailure } from "@/lib/api-client";

const SLOW_AFTER_MS = 8_000;

/** Loading (spec 3.2 + 10): a skeleton of the layout, and a "still thinking" line after 8 s. */
export function CritiqueSkeleton() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <div className="flex flex-col gap-8" role="status" aria-live="polite" data-testid="critique-loading">
      <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <span className="size-2 animate-pulse rounded-full bg-primary" aria-hidden />
        {slow ? "Still thinking… this one's taking longer." : "Reading your plan like a skeptical advisor…"}
      </p>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-3/4" />
      </div>
      <Skeleton className="h-24 w-full rounded-xl" />
      <div className="grid gap-3 sm:grid-cols-3">
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-28 rounded-xl" />
      </div>
    </div>
  );
}

function formatTime(iso?: string): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

/** The error states in spec 10. */
export function CritiqueErrorView({
  error,
  onRetry,
  saved = Boolean(error.planId),
}: {
  error: CritiqueFailure;
  onRetry: () => void;
  /** Whether the plan reached the server; only then does the message say it's saved. */
  saved?: boolean;
}) {
  let title = "Pushback couldn't finish this critique.";
  let body = saved ? "Your plan is saved, so try again." : "Your text is still here, so try again.";
  let canRetry = true;

  if (error.kind === "capacity") {
    title = "Pushback is at capacity right now.";
    body = "Try again in a few minutes.";
  } else if (error.kind === "rate_limited") {
    const at = formatTime(error.retryAt);
    title = "You've hit the hourly limit.";
    body = at ? `Try again at ${at}.` : "Try again a little later.";
    canRetry = false;
  }

  return (
    <div className="flex flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-5" role="alert" data-testid="critique-error">
      <p className="font-semibold">{title}</p>
      <p className="text-sm text-muted-foreground">{body}</p>
      {canRetry ? (
        <Button type="button" variant="outline" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}
