import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Privacy: Pushback", description: "What Pushback collects, why, and who processes it." };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy"
      intro="Your plan is your business. We keep what we need to run Pushback, never sell it, and never send your plan text to analytics."
      updated="18 December 2026"
    >
      <section>
        <h2>What we collect</h2>
        <ul>
          <li>
            <strong>Your plans and critiques:</strong> the two answers you write and the critiques we return, saved so you
            can revise and compare versions.
          </li>
          <li>
            <strong>An account identifier:</strong> when you first request a critique we create an anonymous account and
            keep you signed in with a cookie. No email is needed for this.
          </li>
          <li>
            <strong>Your email address</strong>, only if you add one (to save your plans or upgrade), so we can send you
            sign-in codes.
          </li>
          <li>
            <strong>Billing status:</strong> whether you&apos;re on Pro and your Stripe customer ID. Card details go
            straight to Stripe; we never see or store them.
          </li>
          <li>
            <strong>Usage counts for rate limits:</strong> when you requested critiques, and a salted, one-way hash of your
            IP address. We never store the IP address itself.
          </li>
          <li>
            <strong>Product analytics:</strong> events such as &ldquo;critique requested&rdquo; or &ldquo;paywall
            viewed&rdquo;, with numbers like the version number or response time, and the domain you came from. Never the
            text of your plan. Session recording and automatic click capture are switched off.
          </li>
        </ul>
      </section>

      <section>
        <h2>Who can see your plans</h2>
        <p>
          Only you. Plans are stored with database rules that let an account read its own plans and nothing else. We
          don&apos;t publish, share or sell them, and we don&apos;t use them to train AI models.
        </p>
      </section>

      <section>
        <h2>Services that process your data</h2>
        <ul>
          <li>
            <strong>Supabase</strong> (database and sign-in), hosted in Frankfurt, Germany.
          </li>
          <li>
            <strong>Vercel</strong> (hosting), running in Frankfurt.
          </li>
          <li>
            <strong>Groq</strong>, with <strong>Google Gemini</strong> as a backup: your plan text is sent to them to write
            the critique, under their API terms.
          </li>
          <li>
            <strong>Stripe</strong> (payments and subscription management).
          </li>
          <li>
            <strong>PostHog</strong> (analytics), EU hosting.
          </li>
          <li>
            <strong>Google Gmail</strong> (sending sign-in code emails).
          </li>
        </ul>
      </section>

      <section>
        <h2>Cookies and local storage</h2>
        <p>
          We use the cookies needed to keep you signed in. PostHog stores a random identifier in your browser so events
          from one visit can be counted together. While you&apos;re paying, the plan you typed is kept in this browser
          tab only, so it&apos;s still there when you come back from Stripe. We don&apos;t use advertising cookies.
        </p>
      </section>

      <section>
        <h2>How long we keep it</h2>
        <p>
          Plans and critiques stay until you ask us to delete them. If you cancel Pro, your plans stay readable to you. On
          request we delete your account, plans and critiques; billing records that Stripe must keep by law stay with
          Stripe.
        </p>
      </section>

      <section>
        <h2>Your choices</h2>
        <p>
          You can ask for a copy of your data, a correction, or deletion. Reply to any email Pushback has sent you (such
          as a sign-in code) and we&apos;ll handle it within 30 days. Pushback isn&apos;t intended for anyone under 16.
        </p>
      </section>

      <section>
        <h2>Changes</h2>
        <p>If this policy changes in a way that matters, we&apos;ll update the date above and say so on the site.</p>
      </section>
    </LegalPage>
  );
}
