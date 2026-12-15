import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getShopCategory } from "@/core/shop/categories";
import { listCategoryFilterOptions, listShopProducts, PAGE_SIZE } from "@/core/shop/listing";
import { categoryPath } from "@/core/shop/paths";
import { activeFilterCount, NO_FILTERS, parseShopQuery, shopQueryString } from "@/core/shop/query";
import { navigationCategories } from "../../_components/categories";
import { CategoryChips } from "./_components/category-chips";
import { FilterToolbar } from "./_components/filter-toolbar";
import { Grid, SkeletonCards } from "./_components/grid";
import { NoMatches } from "./_components/no-matches";
import { ProductGrid } from "./_components/product-grid";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// Category page (FR-CAT-013, 11 §5.3). Read per request: a publish, price or stock change shows at once.
// The sort and filters are in the URL query (FR-CAT-014, FR-CAT-015), so Back and Load more keep them.
export default function CategoryPage({ params, searchParams }: Props) {
  return (
    <main className="flex flex-col gap-2 pt-6 pb-16">
      <Suspense
        fallback={
          <Grid>
            <SkeletonCards count={8} />
          </Grid>
        }
      >
        <Category params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Category({ params, searchParams }: Props) {
  await connection();
  const category = await getShopCategory((await params).slug);
  if (!category) notFound();
  const query = parseShopQuery(await searchParams);
  const queryString = shopQueryString(query);
  const filtering = activeFilterCount(query.filters) > 0;
  // "Clear filters" keeps the sort the customer chose.
  const sortOnly = shopQueryString({ sort: query.sort, filters: NO_FILTERS });
  const clearedQuery = sortOnly ? `?${sortOnly}` : "";
  const [categories, first, options] = await Promise.all([
    navigationCategories(),
    listShopProducts({ categoryId: category.id, ...query, offset: 0, limit: PAGE_SIZE }),
    listCategoryFilterOptions(category.id),
  ]);
  return (
    <>
      <h1 className="px-gutter text-title font-medium break-words">
        {category.name}
        {first.total > 0 && <sup className="ml-1 text-micro">{first.total}</sup>}
      </h1>
      <CategoryChips categories={categories} current={category.id} />
      {first.total > 0 || filtering ? (
        <>
          <FilterToolbar
            key={`toolbar-${category.id}?${queryString}`}
            categoryId={category.id}
            query={query}
            total={first.total}
            options={options}
          />
          {first.total > 0 ? (
            <ProductGrid
              key={`grid-${category.id}?${queryString}`}
              categoryId={category.id}
              query={queryString}
              first={first}
            />
          ) : (
            <NoMatches href={categoryPath(category.slug) + clearedQuery} />
          )}
        </>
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
