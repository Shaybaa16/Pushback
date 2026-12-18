"use client";

import { cn } from "@/lib/utils";

/** Spec 3.3: "v1 · v2 · v3" opens older critiques. Shown once a plan has 2+ critiques. */
export function VersionSwitcher({
  versions,
  selected,
  onSelect,
}: {
  versions: { id: string; n: number }[];
  selected: string;
  onSelect: (id: string) => void;
}) {
  if (versions.length < 2) return null;
  return (
    <nav aria-label="Versions of this plan" className="flex flex-wrap items-center gap-1.5 text-sm">
      <span className="mr-1 text-muted-foreground">Versions:</span>
      {versions.map((v) => {
        const active = v.id === selected;
        return (
          <button
            key={v.id}
            type="button"
            onClick={() => onSelect(v.id)}
            aria-current={active ? "true" : undefined}
            className={cn(
              "rounded-md px-2.5 py-1 font-medium tabular-nums transition-colors",
              active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            v{v.n}
          </button>
        );
      })}
    </nav>
  );
}
