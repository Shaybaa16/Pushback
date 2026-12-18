import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

/** A plain, readable page for About, Privacy and Terms. */
export function LegalPage({ title, intro, updated, children }: { title: string; intro?: string; updated?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-5 pt-10 pb-20 sm:px-6 sm:pt-14">
        <header className="flex flex-col gap-3 border-b pb-8">
          <h1 className="text-4xl font-bold tracking-tight">{title}</h1>
          {intro ? <p className="text-lg leading-relaxed text-muted-foreground">{intro}</p> : null}
          {updated ? <p className="text-xs text-muted-foreground">Last updated {updated}</p> : null}
        </header>
        <div className="flex flex-col gap-8 pt-8 text-[15px] leading-relaxed [&_a]:font-medium [&_a]:text-primary [&_a]:underline-offset-4 hover:[&_a]:underline [&_h2]:text-xl [&_h2]:font-bold [&_h2]:tracking-tight [&_li]:pl-1 [&_section]:flex [&_section]:flex-col [&_section]:gap-3 [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-1.5 [&_ul]:pl-5">
          {children}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
