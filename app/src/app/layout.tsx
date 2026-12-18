import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Pushback: your go-to-market plan, pressure-tested",
  description: "Get the pushback a sharp advisor would give your go-to-market plan.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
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
