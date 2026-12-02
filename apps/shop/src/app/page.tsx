import { Button } from "@ibrandz/ui/button";

// M0 token check page. Not a real page: P3a replaces it with the home page.
export default function TokensPage() {
  return (
    <main>
      {/* Black area: the only place champagne may appear (DES-102). */}
      <div className="flex h-[var(--announce-h)] items-center justify-center bg-black px-gutter">
        <p className="text-announce uppercase tracking-ui text-accent">Island-wide delivery in Sri Lanka</p>
      </div>

      <section className="mx-auto flex max-w-xl flex-col gap-6 px-gutter py-12">
        <p className="text-[18px] font-bold uppercase tracking-logo">I-BRANDZ</p>
        <h1 className="text-hero-sm font-medium uppercase tracking-hero lg:text-hero">Design tokens</h1>
        <p className="text-body text-black">
          This page only shows that the fonts, colours and sizes from the design system are wired up. The real
          pages come in later phases.
        </p>
        <p className="text-ui text-grey-text">Secondary text uses the grey token.</p>

        <Button fullWidth data-testid="primary-button">
          Primary button
        </Button>
      </section>
    </main>
  );
}
