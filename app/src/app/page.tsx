import {
  ArrowDown,
  ArrowRight,
  Check,
  ChevronDown,
  FlaskConical,
  Gauge,
  GitCompareArrows,
  Lock,
  PenLine,
  RefreshCw,
  Swords,
  TriangleAlert,
  X,
} from "lucide-react";
import Link from "next/link";
import { PushbackTool } from "@/components/pushback-tool";
import { SampleCritique } from "@/components/sample-critique";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { buttonVariants } from "@/components/ui/button";
import { FREE_OWN_PLANS, FREE_RESCORES, PRO_PRICE_USD } from "@/lib/limits";
import { cn } from "@/lib/utils";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

const FEATURES = [
  { icon: Swords, title: "A blunt verdict", body: "One sentence on whether the plan holds up. No flattery, no hedging." },
  { icon: TriangleAlert, title: "Your riskiest assumption", body: "The one belief most likely to sink you, and why it matters." },
  { icon: Gauge, title: "Three scores, with reasons", body: "Ideal customer, channel and offer, each 0–10 against a written guide." },
  { icon: FlaskConical, title: "A test for this week", body: "One concrete action, the time it takes, and what counts as a pass." },
  { icon: GitCompareArrows, title: "Re-score and compare", body: "Fix what it found, re-score, and see exactly which scores moved." },
  { icon: Lock, title: "Private by default", body: "Only you can read your plans. Plan text never goes to analytics." },
];

const PROBLEM = [
  "Friends say it sounds great.",
  "AI assistants agree with whatever you write.",
  "You find out the plan was wrong months later, when nobody buys.",
];

const FIX = [
  "A blunt verdict on whether the plan holds up.",
  "Your riskiest assumption, and three scores with reasons.",
  "One test to run this week, with a clear pass signal.",
];

const STEPS = [
  { icon: PenLine, title: "Write it", body: "Two sentences: what you sell and to whom, and how you'll get your first 10 customers." },
  { icon: Swords, title: "Get pushback", body: "A verdict, your riskiest assumption, three scores, three questions and a test to run this week." },
  { icon: RefreshCw, title: "Sharpen and re-score", body: "Fix what it found, re-score, and watch the scores move version by version." },
];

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

function SectionHeading({ eyebrow, title, body, center = false }: { eyebrow: string; title: string; body?: string; center?: boolean }) {
  return (
    <div className={cn("flex max-w-2xl flex-col gap-3", center && "mx-auto items-center text-center")}>
      <p className="text-sm font-semibold text-primary">{eyebrow}</p>
      <h2 className="text-3xl leading-tight font-bold tracking-tight text-balance sm:text-4xl">{title}</h2>
      {body ? <p className="text-lg leading-relaxed text-muted-foreground">{body}</p> : null}
    </div>
  );
}

/** The landing page is the tool (spec 3.1). */
export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />

      <main className="flex flex-1 flex-col">
        {/* First screen: the problem and the fix. The tool sits right below it (#try). */}
        <section className="relative overflow-hidden border-b">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,oklch(1_0_0/0.04)_1px,transparent_1px),linear-gradient(to_bottom,oklch(1_0_0/0.04)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_top,black_25%,transparent_70%)] bg-[size:44px_44px]"
          />
          <div className="relative mx-auto flex min-h-[calc(100svh-4rem)] w-full max-w-6xl flex-col justify-center gap-9 px-5 py-12 sm:px-8 lg:py-14">
            <div className="flex max-w-3xl flex-col gap-5">
              <p className="flex w-fit items-center gap-2 rounded-full border bg-card/80 px-3 py-1 text-xs font-medium text-muted-foreground shadow-xs backdrop-blur">
                <span className="size-1.5 rounded-full bg-primary" aria-hidden />
                For pre-revenue founders
              </p>
              <h1 className="text-[2.6rem] leading-[1.02] font-bold tracking-[-0.03em] text-balance sm:text-6xl lg:text-[4.25rem]">
                Your <span className="whitespace-nowrap">go-to-market</span> plan,{" "}
                <span className="whitespace-nowrap text-primary">pressure-tested.</span>
              </h1>
              <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
                Most early products don&apos;t fail because they&apos;re bad. They fail because nobody finds them, or the
                people who do won&apos;t pay. Pushback catches that before you spend months building.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <ProblemFixCard
                label="The problem"
                title="Everyone agrees with you."
                items={PROBLEM}
                tone="problem"
              />
              <ProblemFixCard
                label="What Pushback does"
                title="It disagrees, with reasons."
                items={FIX}
                tone="fix"
              />
            </div>

            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <Link href="#try" className={buttonVariants({ size: "lg", className: "h-12 gap-2 px-6 text-base" })}>
                Pressure-test my plan
                <ArrowDown aria-hidden />
              </Link>
              <Link
                href="#sample"
                className={buttonVariants({ variant: "outline", size: "lg", className: "h-12 border-foreground/20 px-6 text-base" })}
              >
                See a sample critique
              </Link>
              <p className="text-sm text-muted-foreground sm:ml-2">Free to try · No sign-up · Private</p>
            </div>
          </div>
        </section>

        {/* The tool */}
        <section id="try" className="scroll-mt-16 border-b bg-card/30">
          <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-10 px-5 py-20 sm:px-8 lg:py-24">
            <SectionHeading
              eyebrow="Try it now"
              title="Write your plan in two sentences."
              body="Or start from an example. A full critique takes about 10 seconds, and examples are always free."
              center
            />
            <div className="w-full max-w-2xl">
              <PushbackTool />
            </div>
            <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
              {["Free to try, no sign-up", "A full critique in seconds", "Private: only you can read your plans"].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <Check className="size-4 text-primary" strokeWidth={2.5} aria-hidden />
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Features */}
        <section className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-5 py-24 sm:px-8">
          <SectionHeading
            eyebrow="What you get back"
            title="Everything a sharp advisor would tell you, in one page."
            body="Each critique follows the same structure, so you can act on it today and compare it tomorrow."
            center
          />
          <div className="grid gap-px overflow-hidden rounded-2xl border bg-border sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="flex flex-col gap-3 bg-card p-7">
                <span className="flex size-10 items-center justify-center rounded-xl bg-accent-soft text-accent-strong ring-1 ring-primary/10">
                  <f.icon className="size-5" aria-hidden />
                </span>
                <h3 className="text-base font-semibold">{f.title}</h3>
                <p className="text-[15px] leading-relaxed text-muted-foreground">{f.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Sample, framed as the product */}
        <section id="sample" className="scroll-mt-16 border-y bg-card/50">
          <div className="mx-auto grid w-full max-w-6xl gap-12 px-5 py-24 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <SectionHeading
              eyebrow="See it in action"
              title="It tells you the part you didn't want to hear."
              body="A sample critique of a common first plan: a decent product aimed at everyone, sold through every channel at once."
            />
            <div className="overflow-hidden rounded-2xl border bg-background shadow-[0_30px_60px_-30px_rgb(0_0_0/0.8)]">
              <div className="flex items-center gap-2 border-b bg-muted/70 px-4 py-2.5">
                <span className="flex gap-1.5" aria-hidden>
                  <span className="size-2.5 rounded-full bg-[#ff5f57]" />
                  <span className="size-2.5 rounded-full bg-[#febc2e]" />
                  <span className="size-2.5 rounded-full bg-[#28c840]" />
                </span>
                <span className="mx-auto truncate rounded-md bg-background px-3 py-0.5 text-[11px] text-muted-foreground">
                  pushback-mu.vercel.app
                </span>
              </div>
              <div className="p-3 sm:p-4">
                <SampleCritique />
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="mx-auto flex w-full max-w-6xl scroll-mt-20 flex-col gap-12 px-5 py-24 sm:px-8">
          <SectionHeading eyebrow="How it works" title="Three steps, a few minutes." center />
          <ol className="relative grid gap-6 md:grid-cols-3">
            <div aria-hidden className="absolute top-6 right-[16%] left-[16%] hidden h-px bg-border md:block" />
            {STEPS.map((step, i) => (
              <li key={step.title} className="relative flex flex-col items-center gap-3 text-center">
                <span className="relative flex size-12 items-center justify-center rounded-2xl border bg-card text-primary shadow-sm">
                  <step.icon className="size-5" aria-hidden />
                  <span className="absolute -top-2 -right-2 flex size-5 items-center justify-center rounded-full bg-foreground text-[11px] font-bold text-background">
                    {i + 1}
                  </span>
                </span>
                <h3 className="mt-2 text-lg font-semibold">{step.title}</h3>
                <p className="max-w-xs text-[15px] leading-relaxed text-muted-foreground">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Pricing */}
        <section id="pricing" className="scroll-mt-20 border-y bg-card/50">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-5 py-24 sm:px-8">
            <SectionHeading
              eyebrow="Pricing"
              title="Start free. Upgrade when you're iterating."
              body="An hour with an advisor costs $150 or more. Pro is $19 a month, and you can cancel anytime."
              center
            />
            <div className="mx-auto grid w-full max-w-4xl gap-6 md:grid-cols-2">
              <PriceCard name="Free" price="$0" blurb="For trying it on your idea." features={FREE_FEATURES} cta="Start free" />
              <PriceCard
                name="Pro"
                price={`$${PRO_PRICE_USD}`}
                per="/month"
                blurb="For founders sharpening a plan every week."
                features={PRO_FEATURES}
                cta="Get Pro"
                highlight
              />
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="mx-auto grid w-full max-w-6xl scroll-mt-20 gap-10 px-5 py-24 sm:px-8 lg:grid-cols-[0.8fr_1.2fr]">
          <SectionHeading eyebrow="FAQ" title="Questions" body="Anything else? Reply to any email we send you." />
          <div className="flex flex-col divide-y rounded-2xl border bg-card shadow-xs">
            {FAQ.map((item) => (
              <details key={item.q} className="group px-6 py-5 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                  {item.q}
                  <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <p className="pt-3 text-[15px] leading-relaxed text-muted-foreground">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Closing call to action */}
        <section className="mx-auto w-full max-w-6xl px-5 pb-24 sm:px-8">
          <div className="relative overflow-hidden rounded-3xl border bg-card px-6 py-14 text-center sm:px-12 sm:py-20">
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-40 left-1/2 size-[560px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,oklch(0.68_0.18_42/0.22),transparent)] blur-2xl"
            />
            <div className="relative mx-auto flex max-w-xl flex-col items-center gap-5">
              <h2 className="text-3xl leading-tight font-bold tracking-tight text-balance sm:text-5xl">
                Find the hole in your plan before your customers do.
              </h2>
              <p className="text-lg text-muted-foreground">Two sentences. A few seconds. No sign-up.</p>
              <Link href="/#try" className={buttonVariants({ size: "lg", className: "mt-2 h-12 gap-2 px-6 text-base" })}>
                Pressure-test my plan
                <ArrowRight aria-hidden />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

function ProblemFixCard({
  label,
  title,
  items,
  tone,
}: {
  label: string;
  title: string;
  items: string[];
  tone: "problem" | "fix";
}) {
  const Mark = tone === "problem" ? X : Check;
  return (
    <div
      className={cn(
        "flex flex-col gap-4 rounded-2xl border p-6 sm:p-7",
        tone === "fix" ? "border-primary/30 bg-accent-soft/40" : "bg-card/70",
      )}
    >
      <div className="flex flex-col gap-1">
        <p className={cn("text-xs font-semibold tracking-wider uppercase", tone === "fix" ? "text-primary" : "text-muted-foreground")}>
          {label}
        </p>
        <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{title}</h2>
      </div>
      <ul className="flex flex-col gap-2.5 text-[15px] leading-relaxed">
        {items.map((item) => (
          <li key={item} className="flex gap-3">
            <Mark
              className={cn("mt-1 size-4 shrink-0", tone === "fix" ? "text-primary" : "text-muted-foreground")}
              strokeWidth={2.5}
              aria-hidden
            />
            <span className={tone === "fix" ? "text-foreground" : "text-muted-foreground"}>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PriceCard({
  name,
  price,
  per,
  blurb,
  features,
  cta,
  highlight = false,
}: {
  name: string;
  price: string;
  per?: string;
  blurb: string;
  features: string[];
  cta: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative flex flex-col gap-6 rounded-3xl border bg-card p-8",
        highlight ? "border-primary/40 shadow-[0_30px_60px_-30px_rgb(0_0_0/0.8)] ring-1 ring-primary/30" : "shadow-xs",
      )}
    >
      {highlight ? (
        <span className="absolute -top-3 left-8 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
          Most useful
        </span>
      ) : null}
      <div className="flex flex-col gap-2">
        <h3 className="text-lg font-semibold">{name}</h3>
        <p className="text-sm text-muted-foreground">{blurb}</p>
      </div>
      <p className="flex items-baseline gap-1">
        <span className="text-5xl font-bold tracking-tight">{price}</span>
        {per ? <span className="text-muted-foreground">{per}</span> : null}
      </p>
      <Link
        href="/#try"
        className={buttonVariants({ variant: highlight ? "default" : "outline", size: "lg", className: "h-11 w-full text-base" })}
      >
        {cta}
      </Link>
      <ul className="flex flex-col gap-3 border-t pt-6 text-[15px]">
        {features.map((f) => (
          <li key={f} className="flex gap-3">
            <Check className="mt-0.5 size-4 shrink-0 text-primary" strokeWidth={2.5} aria-hidden />
            {f}
          </li>
        ))}
      </ul>
    </div>
  );
}
