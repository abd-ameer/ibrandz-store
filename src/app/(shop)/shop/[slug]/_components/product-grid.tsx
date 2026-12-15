"use client";

import { useState, useTransition } from "react";
import type { ShopListing } from "@/core/shop/listing";
import { Button } from "@/ui/button";
import { ProductCard } from "@/ui/product-card";
import { loadMoreProducts } from "../actions";
import { Grid, SkeletonCards } from "./grid";

type More = Pick<ShopListing, "products" | "hasMore"> & { offset: number };

/**
 * The cards and "Load more" (DES-030). `query` is the page's sort and filters as a query string; give the grid
 * key={categoryId + query} so a new sort or filter starts again from the first page.
 */
export function ProductGrid({
  categoryId,
  query,
  first,
}: {
  categoryId: string;
  query: string;
  first: ShopListing;
}) {
  // Only the later pages are kept here: the first one is always what the server last sent.
  const [more, setMore] = useState<More | null>(null);
  const [failed, setFailed] = useState(false);
  const [loading, startLoading] = useTransition();

  const shown = new Set(first.products.map((p) => p.id));
  const products = [...first.products, ...(more?.products.filter((p) => !shown.has(p.id)) ?? [])];
  const hasMore = more ? more.hasMore : first.hasMore;

  function loadMore() {
    const offset = more?.offset ?? first.products.length;
    startLoading(async () => {
      try {
        const next = await loadMoreProducts(categoryId, offset, query);
        setFailed(false);
        setMore((before) => ({
          // A product published meanwhile shifts the pages by one: never show a card twice.
          products: [
            ...(before?.products ?? []),
            ...next.products.filter((p) => !before?.products.some((b) => b.id === p.id)),
          ],
          hasMore: next.hasMore,
          offset: offset + next.products.length,
        }));
      } catch {
        setFailed(true);
      }
    });
  }

  return (
    <>
      <Grid>
        {products.map((product, i) => (
          <li key={product.id} className="min-w-0">
            <ProductCard product={product} eager={i < 4} />
          </li>
        ))}
        {loading && <SkeletonCards count={4} />}
      </Grid>
      {hasMore && (
        <div className="mt-12 flex flex-col items-center gap-3 px-gutter">
          <Button variant="secondary" onClick={loadMore} disabled={loading}>
            Load more
          </Button>
          {failed && (
            <p role="alert" className="text-body text-error">
              Could not load more products. Please try again.
            </p>
          )}
        </div>
      )}
    </>
  );
}
