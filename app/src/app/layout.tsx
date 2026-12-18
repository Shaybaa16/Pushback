import type { Metadata } from "next";
import { Instrument_Sans, JetBrains_Mono, Schibsted_Grotesk } from "next/font/google";
import "./globals.css";

// Headings: a blunt, editorial grotesk. Body: a clean, readable sans. Numbers and code: a mono.
const display = Schibsted_Grotesk({ variable: "--font-display", subsets: ["latin"] });
const body = Instrument_Sans({ variable: "--font-body", subsets: ["latin"] });
const code = JetBrains_Mono({ variable: "--font-code", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://pushback-mu.vercel.app"),
  title: "Pushback: your go-to-market plan, pressure-tested",
  description:
    "Write your go-to-market plan in two sentences. Get a blunt verdict, your riskiest assumption, three scores and a test to run this week. Free to try, no sign-up.",
  openGraph: {
    title: "Pushback: your go-to-market plan, pressure-tested",
    description: "The honest second opinion on your go-to-market plan. Free to try, no sign-up.",
    siteName: "Pushback",
    type: "website",
  },
  twitter: { card: "summary", title: "Pushback", description: "Your go-to-market plan, pressure-tested." },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable} ${code.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <noscript>
          <p className="bg-accent-soft px-5 py-3 text-center text-sm">
            Pushback needs JavaScript to run. Turn it on and reload the page.
          </p>
        </noscript>
        {children}
      </body>
    </html>
  );
}
