import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PrintButton } from "@/components/print-button";
import { SCORE_LABELS } from "@/components/score-card";
import { loadIsPro, loadPlan } from "@/lib/plans";
import { SCORE_KEYS } from "@/lib/scores";

export const metadata: Metadata = { title: "Print: Pushback", robots: { index: false } };

/** Spec 3.7: a clean page for the browser's "Save as PDF". Pro only. */
export default function PrintPage(props: PageProps<"/p/[planId]/print">) {
  return (
    // The print view stays light on screen and on paper, whatever the site theme.
    <main className="theme-light flex-1 bg-background text-foreground">
      <div className="mx-auto w-full max-w-2xl px-6 py-10 print:max-w-none print:p-0">
        <Suspense fallback={<p className="text-muted-foreground">Loading…</p>}>
          <Printable {...props} />
        </Suspense>
      </div>
    </main>
  );
}

async function Printable({ params, searchParams }: PageProps<"/p/[planId]/print">) {
  await io();
  const { planId } = await params;
  const { v } = await searchParams;
  const [plan, isPro] = await Promise.all([loadPlan(planId), loadIsPro()]);
  if (!plan) notFound();
  if (!isPro) {
    return (
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-bold">The print view is part of Pro.</h1>
        <Link href={`/p/${plan.id}`} className="text-primary underline underline-offset-4">
          Back to your plan
        </Link>
      </div>
    );
  }
  const done = plan.versions.filter((x) => x.status === "done" && x.critique);
  const wanted = Number(typeof v === "string" ? v : NaN);
  const version = done.find((x) => x.n === wanted) ?? done.at(-1);
  if (!version?.critique) notFound();
  const c = version.critique;

  return (
    <article className="flex flex-col gap-7 text-[15px] leading-relaxed print:text-[11pt]">
      <div className="flex items-center justify-between gap-4 print:hidden">
        <Link href={`/p/${plan.id}`} className="text-sm text-muted-foreground hover:text-foreground">
          ← Back to the plan
        </Link>
        <PrintButton />
      </div>
      <header className="flex flex-col gap-1 border-b pb-5">
        <p className="text-sm font-extrabold tracking-tight">
          Push<span className="text-primary">back</span>
        </p>
        <h1 className="text-2xl font-bold tracking-tight">{plan.title}</h1>
        <p className="text-sm text-muted-foreground">
          Version {version.n} · {new Date(version.created_at).toLocaleDateString("en", { dateStyle: "long" })}
        </p>
      </header>

      <section className="flex flex-col gap-2">
        <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">The plan</h2>
        <p>
          <strong>What are you selling, and to whom?</strong> {version.offer_text}
        </p>
        <p>
          <strong>How will you get your first 10 customers?</strong> {version.channel_text}
        </p>
      </section>

      <section className="flex flex-col gap-2 break-inside-avoid">
        <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">Verdict</h2>
        <p className="text-lg font-semibold">{c.verdict}</p>
      </section>

      <section className="flex flex-col gap-2 break-inside-avoid">
        <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">Riskiest assumption</h2>
        <p className="font-semibold">{c.riskiest_assumption.assumption}</p>
        <p>{c.riskiest_assumption.why_it_matters}</p>
      </section>

      <section className="flex flex-col gap-2 break-inside-avoid">
        <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">Scores</h2>
        <table className="w-full border-collapse text-left">
          <tbody>
            {SCORE_KEYS.map((k) => (
              <tr key={k} className="border-t align-top">
                <th className="py-2 pr-4 font-semibold whitespace-nowrap">{SCORE_LABELS[k]}</th>
                <td className="py-2 pr-4 font-bold tabular-nums">{c.scores[k].score}/10</td>
                <td className="py-2">{c.scores[k].reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="flex flex-col gap-2 break-inside-avoid">
        <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          3 questions you can&apos;t answer yet
        </h2>
        <ol className="list-decimal pl-5">
          {c.questions.map((q) => (
            <li key={q} className="py-0.5">
              {q}
            </li>
          ))}
        </ol>
      </section>

      <section className="flex flex-col gap-2 break-inside-avoid">
        <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">Your test for this week</h2>
        <p className="font-semibold">{c.test_this_week.action}</p>
        <p>
          <strong>Time needed:</strong> {c.test_this_week.time_needed}
        </p>
        <p>
          <strong>It passes if:</strong> {c.test_this_week.pass_signal}
        </p>
      </section>
    </article>
  );
}
