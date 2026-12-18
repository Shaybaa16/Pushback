import { SiteFooter } from "@/components/site-footer";
import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SignInForm } from "@/components/sign-in-form";

export const metadata: Metadata = { title: "Sign in: Pushback" };

/** Returning users (spec 7): email → 6-digit code → My plans. */
export default function SignInPage() {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-10 pb-20 sm:pt-16">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tight">Sign in</h1>
          <p className="text-muted-foreground">We&apos;ll email you a 6-digit code. No password needed.</p>
        </div>
        <div className="rounded-2xl border bg-card p-5 shadow-xs sm:p-6">
          <SignInForm />
        </div>
        <p className="text-sm text-muted-foreground">
          New here? You don&apos;t need an account to start.{" "}
          <Link href="/" className="font-medium text-primary underline-offset-4 hover:underline">
            Pressure-test a plan
          </Link>
          .
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
