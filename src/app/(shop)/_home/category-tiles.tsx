import Link from "next/link";
import type { ShopCategory } from "@/core/shop/categories";
import { categoryPath } from "@/core/shop/paths";
import { TILE_BUTTON } from "./content";
import { GLASS_BUTTON } from "./glass-link";

// DES-020 row 3: one tile per category that has a Published product. Black until lifestyle photos arrive
// (OQ-055). Stacked on a phone, side by side on a laptop (3 at launch; more wrap onto another row). The whole tile is the link.
export function CategoryTiles({ categories }: Readonly<{ categories: ShopCategory[] }>) {
  if (categories.length === 0) return null;
  return (
    <section aria-label="Shop by category" className="pt-12">
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] gap-(--grid-gap-x)">
        {categories.map((c) => (
          <li key={c.id}>
            <Link
              href={categoryPath(c.slug)}
              data-testid="category-tile"
              className="flex aspect-[4/5] flex-col items-center justify-end gap-4 bg-black px-gutter pb-10 text-center text-white focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white lg:aspect-auto lg:h-[70svh] lg:min-h-[480px]"
            >
              <span className="text-hero-sm font-medium uppercase tracking-hero break-words lg:text-hero">
                {c.name}
              </span>
              <span className={GLASS_BUTTON}>{TILE_BUTTON}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
