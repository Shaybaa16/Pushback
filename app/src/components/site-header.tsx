import Link from "next/link";
import { HeaderNav } from "@/components/header-nav";
import { Logo } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/75 backdrop-blur-lg">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 sm:px-8">
        <Logo />
        <nav className="flex items-center gap-1 text-sm font-medium sm:gap-6" aria-label="Main">
          <Link href="/#how" className="hidden text-muted-foreground transition-colors hover:text-foreground md:inline">
            How it works
          </Link>
          <Link href="/#pricing" className="hidden text-muted-foreground transition-colors hover:text-foreground sm:inline">
            Pricing
          </Link>
          <Link href="/about" className="hidden text-muted-foreground transition-colors hover:text-foreground md:inline">
            About
          </Link>
          <span className="px-2 sm:px-0">
            <HeaderNav />
          </span>
          <Link href="/#try" className={buttonVariants({ size: "sm", className: "h-9 px-3.5" })}>
            Try it free
          </Link>
        </nav>
      </div>
    </header>
  );
}
