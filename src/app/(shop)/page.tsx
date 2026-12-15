import { connection } from "next/server";
import { Suspense } from "react";
import { listShopProducts } from "@/core/shop/listing";
import { navigationCategories } from "./_components/categories";
import { BrandStrip } from "./_home/brand-strip";
import { CategoryTiles } from "./_home/category-tiles";
import { Hero } from "./_home/hero";
import { HeroLinks } from "./_home/hero-links";
import { NewInSection } from "./_home/new-in-section";

// Home page (11 §5.2, DES-020). Read per request: a publish shows at once. The hero is static, so the header is
// transparent from the first paint and there is one hero in the page; its links and the sections below stream in.
const NEW_IN_COUNT = 12; // FR-CAT-015
// A tile shows the best photo of its category: the first of its newest in-stock products that has one (11 §7).
const TILE_CANDIDATES = 4;

export default function HomePage() {
  return (
    <main>
      <Hero>
        <Suspense fallback={null}>
          <HeroLinks />
        </Suspense>
      </Hero>
      <Suspense fallback={null}>
        <Sections />
      </Suspense>
    </main>
  );
}

async function Sections() {
  await connection(); // read per request, before the listings make their random ids
  const [categories, newest] = await Promise.all([
    navigationCategories(),
    // No category: the whole shop, newest first.
    listShopProducts({ offset: 0, limit: NEW_IN_COUNT }),
  ]);
  const tiles = await Promise.all(
    categories.map(async (category) => {
      const { products } = await listShopProducts({ categoryId: category.id, offset: 0, limit: TILE_CANDIDATES });
      return { category, photoUrl: products.find((p) => p.photoUrl)?.photoUrl ?? null };
    }),
  );
  return (
    <>
      <NewInSection products={newest.products} firstCategory={categories[0]} />
      <CategoryTiles tiles={tiles} />
      <BrandStrip />
    </>
  );
}
