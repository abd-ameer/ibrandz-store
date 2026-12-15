import Image from "next/image";
import Link from "next/link";
import type { ShopCategory } from "@/core/shop/categories";
import { categoryPath } from "@/core/shop/paths";
import { TILE_BUTTON } from "./content";

export type CategoryTile = { category: ShopCategory; photoUrl: string | null };

// DES-020 row 3, 11 §7: one tile per category that has a Published product. Its best product photo on #F7F7F7
// with black text (the fallback until lifestyle photos arrive, OQ-055). Stacked on a phone, side by side on a
// laptop (3 at launch; more wrap onto another row). The whole tile is the link. Below the first screen, so
// photos load lazily in a box that keeps its space (NFR-PERF-003).
export function CategoryTiles({ tiles }: Readonly<{ tiles: CategoryTile[] }>) {
  if (tiles.length === 0) return null;
  return (
    <section aria-label="Shop by category" className="pt-12">
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] gap-(--grid-gap-x)">
        {tiles.map(({ category, photoUrl }) => (
          <li key={category.id}>
            <Link
              href={categoryPath(category.slug)}
              data-testid="category-tile"
              className="flex h-full flex-col bg-surface text-black focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-black"
            >
              <div className="relative aspect-[4/5] w-full">
                {photoUrl && (
                  <Image
                    src={photoUrl}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 33vw, 100vw"
                    loading="lazy"
                    className="object-cover"
                  />
                )}
              </div>
              <span className="flex flex-col items-center gap-4 px-gutter py-8 text-center">
                <span className="text-hero-sm font-medium uppercase tracking-hero break-words lg:text-hero">
                  {category.name}
                </span>
                <span className="inline-flex h-btn-sm items-center justify-center rounded-sm border border-black px-6 text-ui font-medium uppercase">
                  {TILE_BUTTON}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
