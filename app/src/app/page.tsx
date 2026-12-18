import { ArrowRight, Check, ChevronDown, PenLine, RefreshCw, Swords } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { PushbackTool } from "@/components/pushback-tool";
import { SampleCritique } from "@/components/sample-critique";
import { SiteFooter } from "@/components/site-footer";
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

const FAQ = [
  {
    q: "Who is Pushback for?",
    a: "Founders before their first paying customers: you have an idea and a rough plan for reaching buyers, and you want to know where it breaks before you spend months on it.",
  },
  {
    q: "Isn't this just ChatGPT with a prompt?",
    a: "It's built to disagree with you. Every critique is scored against a written guide for testing a market, which looks for the usual traps: a customer group that's too broad, a channel that doesn't reach the buyers, an offer with no reason to switch.",
  },
  {
    q: "Do I need an account?",
    a: "No. You can try the examples and write a plan of your own without signing up. Add an email only when you want to keep going, so your plans stay yours.",
  },
  {
    q: "Is my plan private?",
    a: "Yes. Only you can read your plans. We never send plan text to analytics, never share it, and never use it to train models.",
  },
  {
    q: "How accurate is it?",
    a: "It's an AI opinion and it can be wrong; you know your market best. Use it the way you'd use a sharp friend: to find the question you've been avoiding, then go test it.",
  },
  {
    q: "Can I cancel Pro?",
    a: "Anytime, from Manage subscription. Pro stays on until the end of the month you paid for.",
  },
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
        <div id="try" className="scroll-mt-24">
          <PushbackTool />
        </div>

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

        <section aria-labelledby="faq-heading" className="flex flex-col gap-6">
          <h2 id="faq-heading" className="text-2xl font-bold tracking-tight">
            Questions
          </h2>
          <div className="flex flex-col divide-y rounded-2xl border bg-card shadow-xs">
            {FAQ.map((item) => (
              <details key={item.q} className="group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                  {item.q}
                  <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <p className="pt-3 text-[15px] leading-relaxed text-muted-foreground">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="flex flex-col items-start gap-5 rounded-3xl bg-foreground px-6 py-10 text-background sm:px-10 sm:py-12">
          <h2 className="max-w-md text-3xl leading-tight font-bold tracking-tight text-balance">
            Find the hole in your plan before your customers do.
          </h2>
          <p className="max-w-md text-background/70">Two sentences, about ten seconds, no sign-up.</p>
          <Link href="/#try" className={buttonVariants({ size: "lg", className: "h-11 gap-2 px-5 text-base" })}>
            Pressure-test my plan
            <ArrowRight aria-hidden />
          </Link>
        </section>
      </main>

      <SiteFooter />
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
