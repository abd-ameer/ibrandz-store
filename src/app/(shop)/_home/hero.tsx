import Link from "next/link";
import type { ShopCategory } from "@/core/shop/categories";
import { categoryPath } from "@/core/shop/paths";
import { HERO } from "./content";
import { GLASS_BUTTON } from "./glass-link";

// DES-020 row 1, DES-021: one photo, no video. No photo has arrived yet, so this is the black fallback
// (11 §7, DES-102): champagne eyebrow, white headline, 40 x 1 px champagne rule. `data-hero` makes the
// layout pull it under the header, which is transparent over it (DES-011). Text sits low and centred.
export function Hero({ categories }: Readonly<{ categories: ShopCategory[] }>) {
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
      {categories.length > 0 && (
        <div className="mt-8 flex flex-wrap justify-center gap-2">
          {categories.slice(0, 2).map((c) => (
            <Link key={c.id} href={categoryPath(c.slug)} className={GLASS_BUTTON}>
              Shop {c.name}
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
