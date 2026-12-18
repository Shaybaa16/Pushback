import { SiteFooter } from "@/components/site-footer";
import type { Metadata } from "next";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CritiqueSkeleton } from "@/components/critique-states";
import { PlanView } from "@/components/plan-view";
import { SiteHeader } from "@/components/site-header";
import { loadIsPro, loadPlan } from "@/lib/plans";

export const metadata: Metadata = {
  title: "Your plan: Pushback",
  robots: { index: false },
};

/**
 * The plan page (spec 3.2). The header shows at once; the plan streams in behind the
 * skeleton, because it's read with the visitor's cookie (row-level security: owner only).
 */
export default function PlanPage({ params }: PageProps<"/p/[planId]">) {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-5 pt-6 pb-20 sm:px-6 sm:pt-10">
        <Suspense fallback={<CritiqueSkeleton />}>
          <Plan params={params} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}

async function Plan({ params }: { params: PageProps<"/p/[planId]">["params"] }) {
  // Everything below is per request (cookies, the clock inside Supabase Auth): keep it out of the static shell.
  await io();
  const { planId } = await params;
  const [plan, isPro] = await Promise.all([loadPlan(planId), loadIsPro()]);
  if (!plan || plan.versions.length === 0) notFound();
  return <PlanView plan={plan} isPro={isPro} />;
}
