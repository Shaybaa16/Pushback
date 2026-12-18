import Link from "next/link";
import { HeaderNav } from "@/components/header-nav";

export function SiteHeader() {
  return (
    <header className="mx-auto flex w-full max-w-3xl items-center justify-between px-5 py-5 sm:px-6">
      <Link href="/" className="text-lg font-extrabold tracking-tight">
        Push<span className="text-primary">back</span>
      </Link>
      <nav className="flex items-center gap-5 text-sm font-medium">
        <Link href="/#pricing" className="text-muted-foreground hover:text-foreground">
          Pricing
        </Link>
        <HeaderNav />
      </nav>
    </header>
  );
}
