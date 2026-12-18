import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "About: Pushback",
  description: "Why Pushback exists, and how it judges a go-to-market plan.",
};

export default function AboutPage() {
  return (
    <LegalPage
      title="About Pushback"
      intro="Most founders don't fail because the product is bad. They fail because nobody finds it, or the people who do won't pay. Pushback exists to catch that before you spend months building."
    >
      <section>
        <h2>The problem</h2>
        <p>
          Early on, everyone around you is kind. Friends say it sounds great, and AI assistants agree with whatever you
          write. Real advisors who will tell you the hard part cost $150 or more an hour, and you need them most before
          you can afford them.
        </p>
        <p>
          Pushback gives you that second opinion in seconds: blunt, specific to your plan, and focused on the two
          questions that sink most early products. Who exactly is this for, and how will the first ten of them hear
          about it?
        </p>
      </section>

      <section>
        <h2>How it judges a plan</h2>
        <p>
          Every critique is scored against a written guide, not a vibe. The guide is built from a founder&apos;s own
          framework for testing a market fast, drawing on Chris Guillebeau&apos;s <em>The $100 Startup</em>. It scores
          three things from 0 to 10, each with a reason:
        </p>
        <ul>
          <li>
            <strong>Ideal customer:</strong> a group narrow enough to find, with a pain they already feel.
          </li>
          <li>
            <strong>Channel:</strong> a route that reaches those buyers, ideally you contacting named people yourself.
          </li>
          <li>
            <strong>Offer:</strong> what they get, what it costs, and why they&apos;d switch now.
          </li>
        </ul>
        <p>
          Then it names your riskiest assumption, the three questions you can&apos;t answer yet, and one test you can run
          this week, with a clear pass signal. You fix what it found, re-score, and see which scores moved.
        </p>
      </section>

      <section>
        <h2>What it isn&apos;t</h2>
        <p>
          Pushback is a sparring partner, not an oracle. It is written by AI and can be wrong, and you know your market
          better than any model. A strong plan should get a strong score: we test for that too, so the tool doesn&apos;t
          invent weaknesses just to sound tough.
        </p>
      </section>

      <section>
        <h2>How it&apos;s built</h2>
        <p>
          Next.js on Vercel, Supabase for accounts and data (hosted in Frankfurt), Groq and Google Gemini for the
          critiques, Stripe for payments and PostHog for privacy-friendly analytics. Every change to the scoring guide is
          checked against a set of test plans before it ships.
        </p>
      </section>

      <section>
        <h2>Try it</h2>
        <p>
          No sign-up needed. <Link href="/">Pressure-test a plan</Link>, or start with one of the examples.
        </p>
      </section>
    </LegalPage>
  );
}
