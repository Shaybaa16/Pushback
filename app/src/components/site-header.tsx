import Link from "next/link";
import { HeaderNav } from "@/components/header-nav";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-transparent bg-background/80 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex w-full max-w-3xl items-center justify-between px-5 py-4 sm:px-6">
      <Link href="/" className="text-lg font-extrabold tracking-tight">
        Push<span className="text-primary">back</span>
      </Link>
      <nav className="flex items-center gap-5 text-sm font-medium">
        <Link href="/about" className="hidden text-muted-foreground hover:text-foreground sm:inline">
          About
        </Link>
        <Link href="/#pricing" className="text-muted-foreground hover:text-foreground">
          Pricing
        </Link>
        <HeaderNav />
      </nav>
      </div>
    </header>
  );
}
