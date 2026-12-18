import Link from "next/link";
import { PushbackTool } from "@/components/pushback-tool";
import { FREE_OWN_PLANS, FREE_RESCORES, PRO_PRICE_USD } from "@/lib/limits";

const STEPS = [
  { title: "Write it", body: "Two sentences: what you sell and to whom, and how you'll get your first 10 customers." },
  { title: "Get pushback", body: "A blunt verdict, your riskiest assumption, three scores, and a test to run this week." },
  { title: "Sharpen and re-score", body: "Fix what it found, re-score, and see which scores moved." },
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
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between px-5 py-5 sm:px-6">
        <Link href="/" className="text-lg font-extrabold tracking-tight">
          Push<span className="text-primary">back</span>
        </Link>
        <nav className="flex items-center gap-5 text-sm font-medium">
          <a href="#pricing" className="text-muted-foreground hover:text-foreground">
            Pricing
          </a>
        </nav>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-20 px-5 pt-6 pb-20 sm:px-6 sm:pt-10">
        <PushbackTool />

        <section aria-labelledby="how-heading" className="flex flex-col gap-6">
          <h2 id="how-heading" className="text-2xl font-bold tracking-tight">
            How it works
          </h2>
          <ol className="grid gap-4 sm:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className="flex flex-col gap-2 rounded-xl border bg-card p-5">
                <span className="text-sm font-bold text-primary">{i + 1}</span>
                <h3 className="font-semibold">{step.title}</h3>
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

      <footer className="border-t">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-1 px-5 py-6 text-xs leading-relaxed text-muted-foreground sm:px-6">
          <p>This is a demo: payments run in Stripe test mode, so no real money moves.</p>
          <p>Critiques are in English. Plans are processed by AI providers (Groq, with Google Gemini as a backup).</p>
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
    <div className={`flex flex-col gap-4 rounded-xl border p-5 ${highlight ? "border-primary ring-1 ring-primary" : "bg-card"}`}>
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
            <span className="text-primary" aria-hidden>
              ✓
            </span>
            {f}
          </li>
        ))}
      </ul>
      {note ? <p className="text-xs text-muted-foreground">{note}</p> : null}
    </div>
  );
}
