import { SiteFooter } from "@/components/site-footer";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { buttonVariants } from "@/components/ui/button";

/** Spec 10: a plan link that isn't theirs or doesn't exist. */
export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-start gap-4 px-5 pt-16 pb-20 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight">This page doesn&apos;t exist.</h1>
        <p className="text-muted-foreground">
          Or it&apos;s a plan that belongs to someone else. Plans are private to the person who wrote them.
        </p>
        <Link href="/" className={buttonVariants({ size: "lg", className: "h-11 px-5 text-base" })}>
          Pressure-test a plan
        </Link>
      </main>
      <SiteFooter />
    </div>
  );
}
