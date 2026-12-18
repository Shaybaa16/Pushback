"use client";

import { useEffect } from "react";
import { cn } from "@/lib/utils";

/** A small status message at the bottom of the screen ("You're Pro", "Copied"). */
export function Toast({
  message,
  onDone,
  tone = "default",
  ms = 3_500,
}: {
  message: string;
  onDone: () => void;
  tone?: "default" | "success";
  ms?: number;
}) {
  useEffect(() => {
    const t = window.setTimeout(onDone, ms);
    return () => window.clearTimeout(t);
  }, [message, ms, onDone]);

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="toast"
      className={cn(
        "fixed inset-x-0 bottom-6 z-50 mx-auto w-fit max-w-[90vw] animate-in rounded-full px-5 py-2.5 text-sm font-medium shadow-lg duration-200 fade-in slide-in-from-bottom-2",
        tone === "success" ? "bg-emerald-600 text-white" : "bg-foreground text-background",
      )}
    >
      {message}
    </div>
  );
}
