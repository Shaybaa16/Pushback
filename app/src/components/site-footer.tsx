import Link from "next/link";
import { Logo } from "@/components/logo";

const COLUMNS = [
  { title: "Product", links: [{ href: "/#how", label: "How it works" }, { href: "/#pricing", label: "Pricing" }, { href: "/#faq", label: "FAQ" }] },
  { title: "Company", links: [{ href: "/about", label: "About" }, { href: "/signin", label: "Sign in" }] },
  { title: "Legal", links: [{ href: "/privacy", label: "Privacy" }, { href: "/terms", label: "Terms" }] },
];

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t bg-card">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-5 py-12 text-sm sm:px-8">
        <div className="grid gap-10 md:grid-cols-[1.5fr_repeat(3,1fr)]">
          <div className="flex max-w-xs flex-col gap-3">
            <Logo />
            <p className="leading-relaxed text-muted-foreground">
              The honest second opinion on your go-to-market plan, before you spend months on it.
            </p>
          </div>
          {COLUMNS.map((c) => (
            <nav key={c.title} aria-label={c.title} className="flex flex-col gap-2.5">
              <p className="text-xs font-semibold tracking-wider text-foreground uppercase">{c.title}</p>
              {c.links.map((l) => (
                <Link key={l.href} href={l.href} className="text-muted-foreground transition-colors hover:text-foreground">
                  {l.label}
                </Link>
              ))}
            </nav>
          ))}
        </div>
        <div className="flex flex-col gap-1 border-t pt-6 text-xs leading-relaxed text-muted-foreground sm:flex-row sm:justify-between">
          <p>© 2026 Pushback. Payments run in Stripe test mode, so no real money moves.</p>
          <p>Critiques are written by AI and can be wrong.</p>
        </div>
      </div>
    </footer>
  );
}
