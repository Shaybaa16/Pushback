import Link from "next/link";
import { cn } from "@/lib/utils";

/** The Pushback mark: a push-back chevron in a rounded square, then the wordmark. */
export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2 font-extrabold tracking-tight", className)} aria-label="Pushback home">
      <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_2px_6px_-2px_oklch(0.53_0.19_35/0.6)]">
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M11 6l-6 6 6 6" />
          <path d="M19 6l-6 6 6 6" />
        </svg>
      </span>
      <span className="text-[17px]">Pushback</span>
    </Link>
  );
}
