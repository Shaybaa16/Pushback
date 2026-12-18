import Link from "next/link";

const LINKS = [
  { href: "/about", label: "About" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/signin", label: "Sign in" },
];

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t bg-card/60">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-5 py-10 text-sm sm:px-6">
        <div className="flex flex-col justify-between gap-6 sm:flex-row">
          <div className="flex max-w-xs flex-col gap-2">
            <span className="text-base font-extrabold tracking-tight">
              Push<span className="text-primary">back</span>
            </span>
            <p className="text-muted-foreground">The honest second opinion on your go-to-market plan, before you spend months on it.</p>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-10 gap-y-2 sm:grid-cols-1">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="text-muted-foreground hover:text-foreground">
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex flex-col gap-1 border-t pt-6 text-xs leading-relaxed text-muted-foreground">
          <p>Payments run in Stripe test mode, so no real money moves.</p>
          <p>Critiques are written by AI (Groq, with Google Gemini as a backup) and can be wrong. © 2026 Pushback.</p>
        </div>
      </div>
    </footer>
  );
}
