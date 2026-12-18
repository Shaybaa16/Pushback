import { Check, PenLine, RefreshCw, Swords } from "lucide-react";
import Link from "next/link";
import { PushbackTool } from "@/components/pushback-tool";
import { SampleCritique } from "@/components/sample-critique";
import { SiteHeader } from "@/components/site-header";
import { FREE_OWN_PLANS, FREE_RESCORES, PRO_PRICE_USD } from "@/lib/limits";

const STEPS = [
  { icon: PenLine, title: "Write it", body: "Two sentences: what you sell and to whom, and how you'll get your first 10 customers." },
  { icon: Swords, title: "Get pushback", body: "A blunt verdict, your riskiest assumption, three scores, and a test to run this week." },
  { icon: RefreshCw, title: "Sharpen and re-score", body: "Fix what it found, re-score, and see which scores moved." },
];

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

const FREE_FEATURES = [
  "Unlimited example critiques",
  `${plural(FREE_OWN_PLANS, "plan")} of your own`,
  plural(FREE_RESCORES, "re-score"),
  "No account needed",
];

const PRO_FEATURES = [
  "Unlimited plans and re-scores",
  "Every version saved, with a score trend",
  "Export as Markdown or a print view",
  "Cancel anytime",
];

/** The landing page is the tool (spec 3.1). */
export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-20 px-5 pt-6 pb-20 sm:px-6 sm:pt-10">
        <PushbackTool />

        <section aria-labelledby="sample-heading" className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h2 id="sample-heading" className="text-2xl font-bold tracking-tight">
              What you get back
            </h2>
            <p className="text-muted-foreground">
              A verdict, the one assumption most likely to sink you, three scores with reasons, three questions, and a test
              you can run this week.
            </p>
          </div>
          <SampleCritique />
        </section>

        <section aria-labelledby="how-heading" className="flex flex-col gap-6">
          <h2 id="how-heading" className="text-2xl font-bold tracking-tight">
            How it works
          </h2>
          <ol className="grid gap-4 sm:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className="flex flex-col gap-2 rounded-2xl border bg-card p-5 shadow-xs">
                <span className="flex items-center gap-2">
                  <span className="flex size-8 items-center justify-center rounded-lg bg-accent-soft text-accent-strong">
                    <step.icon className="size-4" aria-hidden />
                  </span>
                  <span className="text-xs font-semibold text-muted-foreground">Step {i + 1}</span>
                </span>
                <h3 className="mt-1 font-semibold">{step.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="pricing" aria-labelledby="pricing-heading" className="flex scroll-mt-6 flex-col gap-6">
          <h2 id="pricing-heading" className="text-2xl font-bold tracking-tight">
            Pricing
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <PriceCard name="Free" price="$0" features={FREE_FEATURES} />
            <PriceCard
              name="Pro"
              price={`$${PRO_PRICE_USD}`}
              per="/month"
              features={PRO_FEATURES}
              note="An hour with an advisor costs $150+."
              highlight
            />
          </div>
        </section>
      </main>

      <footer className="border-t bg-card/60">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-5 py-8 text-xs leading-relaxed text-muted-foreground sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-extrabold tracking-tight text-foreground">
              Push<span className="text-primary">back</span>
            </span>
            <nav className="flex gap-4 text-sm" aria-label="Footer">
              <Link href="/#pricing" className="hover:text-foreground">
                Pricing
              </Link>
              <Link href="/signin" className="hover:text-foreground">
                Sign in
              </Link>
            </nav>
          </div>
          <div className="flex flex-col gap-1">
            <p>This is a demo: payments run in Stripe test mode, so no real money moves.</p>
            <p>Critiques are in English. Plans are processed by AI providers (Groq, with Google Gemini as a backup).</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function PriceCard({
  name,
  price,
  per,
  features,
  note,
  highlight = false,
}: {
  name: string;
  price: string;
  per?: string;
  features: string[];
  note?: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`relative flex flex-col gap-4 rounded-2xl border bg-card p-6 ${
        highlight ? "border-primary shadow-[0_12px_32px_-16px_oklch(0.53_0.19_35/0.45)] ring-1 ring-primary" : "shadow-xs"
      }`}
    >
      {highlight ? (
        <span className="absolute -top-2.5 left-5 rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-semibold text-primary-foreground">
          For founders who iterate
        </span>
      ) : null}
      <div className="flex items-baseline justify-between">
        <h3 className="font-semibold">{name}</h3>
        <p>
          <span className="text-2xl font-bold">{price}</span>
          {per ? <span className="text-sm text-muted-foreground">{per}</span> : null}
        </p>
      </div>
      <ul className="flex flex-col gap-2 text-sm">
        {features.map((f) => (
          <li key={f} className="flex gap-2">
            <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            {f}
          </li>
        ))}
      </ul>
      {note ? <p className="text-xs text-muted-foreground">{note}</p> : null}
    </div>
  );
}
