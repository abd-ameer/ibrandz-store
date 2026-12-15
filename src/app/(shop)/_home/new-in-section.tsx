import Link from "next/link";
import type { ShopProduct } from "@/core/shop/listing";
import type { ShopCategory } from "@/core/shop/categories";
import { categoryPath } from "@/core/shop/paths";
import { ProductCard } from "@/ui/product-card";
import { NEW_IN } from "./content";
import { NewInCarousel } from "./new-in";

// FR-CAT-015, DES-020 row 2: the newest Published products (the caller passes up to 12). "View all" goes to the
// first category. Below the first screen, so every photo loads lazily (NFR-PERF-003). 2.1 cards show on a
// phone and 4.4 on a laptop, so the next card peeks in.
export function NewInSection({
  products,
  firstCategory,
}: Readonly<{ products: ShopProduct[]; firstCategory: ShopCategory | undefined }>) {
  if (products.length === 0) return null;
  return (
    <section aria-labelledby="new-in-title" className="pt-12">
      <div className="flex items-center justify-between px-gutter pb-4">
        <h2 id="new-in-title" className="text-section font-medium uppercase">
          {NEW_IN.title}
        </h2>
        {firstCategory && (
          <Link
            href={categoryPath(firstCategory.slug)}
            className="flex min-h-tap items-center text-section font-medium uppercase underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          >
            {NEW_IN.viewAll} →
          </Link>
        )}
      </div>
      <NewInCarousel>
        {products.map((p) => (
          <li key={p.id} className="w-[47.6%] shrink-0 snap-start lg:w-[22.7%]">
            <ProductCard product={p} />
          </li>
        ))}
      </NewInCarousel>
    </section>
  );
}
