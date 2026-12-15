import { connection } from "next/server";
import { Suspense } from "react";
import { listShopProducts } from "@/core/shop/listing";
import { navigationCategories } from "./_components/categories";
import { BrandStrip } from "./_home/brand-strip";
import { CategoryTiles } from "./_home/category-tiles";
import { Hero } from "./_home/hero";
import { NewInSection } from "./_home/new-in-section";

// Home page (11 §5.2, DES-020). Read per request: a publish shows at once. The black hero is in the
// fallback too, so the page never jumps and the header is transparent from the first paint.
const NEW_IN_COUNT = 12; // FR-CAT-015

export default function HomePage() {
  return (
    <main>
      <Suspense fallback={<Hero categories={[]} />}>
        <Home />
      </Suspense>
    </main>
  );
}

async function Home() {
  await connection(); // read per request, before the listing makes its random ids
  const [categories, newest] = await Promise.all([
    navigationCategories(),
    // No category: the whole shop, newest first.
    listShopProducts({ offset: 0, limit: NEW_IN_COUNT }),
  ]);
  return (
    <>
      <Hero categories={categories} />
      <NewInSection products={newest.products} firstCategory={categories[0]} />
      <CategoryTiles categories={categories} />
      <BrandStrip />
    </>
  );
}
