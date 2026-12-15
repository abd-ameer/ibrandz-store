import { BRAND_STRIP } from "./content";

// DES-022 (Approved, DEC-157): the black band. Champagne only for the label and the square bullets (DES-102).
// 64 px above and below, 48 px of white space above the band.
export function BrandStrip() {
  return (
    <section data-brand-strip aria-label="About I-BRANDZ" className="mt-12 bg-black px-gutter py-16 text-center">
      <p className="text-micro uppercase tracking-[0.08em] text-accent">{BRAND_STRIP.label}</p>
      <h2 className="mx-auto mt-3 max-w-[22ch] text-hero-sm font-medium uppercase tracking-hero text-white break-words">
        {BRAND_STRIP.headline}
      </h2>
      <ul className="mt-6 flex flex-col items-center gap-2 text-ui text-[#d9d9d9]">
        {BRAND_STRIP.facts.slice(0, 3).map((fact) => (
          <li key={fact} className="flex items-center gap-2">
            <span aria-hidden className="size-1.5 shrink-0 bg-accent" />
            {fact}
          </li>
        ))}
      </ul>
    </section>
  );
}
