import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getShopCategory } from "@/core/shop/categories";
import { listShopProducts, PAGE_SIZE } from "@/core/shop/listing";
import { navigationCategories } from "../../_components/categories";
import { CategoryChips } from "./_components/category-chips";
import { Grid, SkeletonCards } from "./_components/grid";
import { ProductGrid } from "./_components/product-grid";

type Props = { params: Promise<{ slug: string }> };

// Category page (FR-CAT-013, 11 §5.3). Read per request: a publish, price or stock change shows at once.
export default function CategoryPage({ params }: Props) {
  return (
    <main className="flex flex-col gap-2 pt-6 pb-16">
      <Suspense
        fallback={
          <Grid>
            <SkeletonCards count={8} />
          </Grid>
        }
      >
        <Category params={params} />
      </Suspense>
    </main>
  );
}

async function Category({ params }: Props) {
  await connection();
  const category = await getShopCategory((await params).slug);
  if (!category) notFound();
  const [categories, first] = await Promise.all([
    navigationCategories(),
    listShopProducts({ categoryId: category.id, offset: 0, limit: PAGE_SIZE }),
  ]);
  return (
    <>
      <h1 className="px-gutter text-title font-medium break-words">
        {category.name}
        {first.total > 0 && <sup className="ml-1 text-micro">{first.total}</sup>}
      </h1>
      <CategoryChips categories={categories} current={category.id} />
      {first.total > 0 ? (
        <ProductGrid key={category.id} categoryId={category.id} first={first} />
      ) : (
        <div className="flex flex-col items-center gap-4 px-gutter pt-16 text-center">
          <p className="text-body">Nothing here yet</p>
          <Link href="/" className="flex min-h-tap items-center text-ui underline underline-offset-2">
            Back to the home page
          </Link>
        </div>
      )}
    </>
  );
}
