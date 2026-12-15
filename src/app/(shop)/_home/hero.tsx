import { HERO } from "./content";

// DES-020 row 1, DES-021: one photo, no video. No photo has arrived yet, so this is the black fallback
// (11 §7, DES-102): champagne eyebrow, white headline, 40 x 1 px champagne rule. `data-hero` makes the
// layout pull it under the header, which is transparent over it (DES-011). Text sits low and centred.
// The hero itself is static; the links to the categories stream into it (read per request).
export function Hero({ children }: Readonly<{ children?: React.ReactNode }>) {
  return (
    <section
      data-hero
      aria-label="Welcome"
      className="flex h-[85svh] min-h-[480px] flex-col items-center justify-end bg-black px-gutter pb-16 text-center text-white lg:h-[calc(100svh-var(--announce-h))] lg:pb-20"
    >
      <p className="text-announce uppercase tracking-[0.08em] text-accent">{HERO.eyebrow}</p>
      <h1 className="mt-3 max-w-[16ch] text-hero-sm font-medium uppercase tracking-hero break-words lg:text-hero">
        {HERO.headline}
      </h1>
      <span aria-hidden className="mt-4 block h-px w-10 bg-accent" />
      {children}
    </section>
  );
}
