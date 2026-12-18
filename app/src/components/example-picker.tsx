"use client";

import { track } from "@/lib/analytics";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { EXAMPLES, type Example } from "@/content/examples";

/** "Try an example" (spec 3.1): fills both fields, never submits. Examples are free [G1]. */
export function ExamplePicker({ onPick }: { onPick: (example: Example) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button type="button" variant="outline" size="lg" className="h-12 gap-2.5 px-5 text-base" />}>
        Try an example
        <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold tracking-wide text-accent-strong uppercase">
          Free
        </span>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 gap-1 p-1.5">
        <p className="px-2.5 pt-1.5 pb-1 text-xs font-medium text-muted-foreground">
          Pick one to fill the form. Examples never count toward your free plans.
        </p>
        {EXAMPLES.map((ex) => (
          <button
            key={ex.id}
            type="button"
            className="rounded-md px-2.5 py-2.5 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
            onClick={() => {
              track("example_used", { example_id: ex.id });
              onPick(ex);
              setOpen(false);
            }}
          >
            {ex.label}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  );
}
