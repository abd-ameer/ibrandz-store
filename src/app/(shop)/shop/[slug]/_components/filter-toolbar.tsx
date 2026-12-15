"use client";

import { X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import type { CategoryFilterOptions } from "@/core/shop/listing";
import {
  activeFilterCount,
  SORT_LABELS,
  SORTS,
  shopQueryString,
  type ShopQuery,
  type ShopSort,
} from "@/core/shop/query";
import { Button } from "@/ui/button";
import { TextField } from "@/ui/text-field";
import { countProducts } from "../actions";

// DES-030, DES-032: the sticky toolbar ("24 products", "Filter & Sort (2)") and its drawer. Nothing changes on the
// page until "Show N products": then the choices go into the URL and the server sends the new list, so Load more
// and Back keep them. No colour filter, no search (invariant 7).

type Draft = {
  sort: ShopSort;
  inStockOnly: boolean;
  sizes: string[];
  fitIds: string[];
  min: string;
  max: string;
};

function toDraft({ sort, filters }: ShopQuery): Draft {
  return {
    sort,
    inStockOnly: filters.inStockOnly,
    sizes: filters.sizes,
    fitIds: filters.fitIds,
    min: filters.minPrice?.toString() ?? "",
    max: filters.maxPrice?.toString() ?? "",
  };
}

function toQuery(draft: Draft): ShopQuery {
  const price = (text: string) => (text === "" ? undefined : Number(text)); // an empty box is ignored
  return {
    sort: draft.sort,
    filters: {
      sizes: draft.sizes,
      fitIds: draft.fitIds,
      minPrice: price(draft.min),
      maxPrice: price(draft.max),
      inStockOnly: draft.inStockOnly,
    },
  };
}

const CLEARED: Draft = { sort: "newest", inStockOnly: false, sizes: [], fitIds: [], min: "", max: "" };

const toggle = (list: string[], value: string) =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

const count = (n: number) => `${n} ${n === 1 ? "product" : "products"}`;

export function FilterToolbar({
  categoryId,
  query,
  total,
  options,
}: {
  categoryId: string;
  query: ShopQuery;
  total: number;
  options: CategoryFilterOptions;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const [draft, setDraft] = useState(() => toDraft(query));
  const [shown, setShown] = useState(total); // the number on the black button
  const applied = shopQueryString(query);
  const active = activeFilterCount(query.filters);
  const title = useId();

  const draftQuery = toQuery(draft);
  const draftString = shopQueryString(draftQuery);

  // "Show N products": ask the server how many the open choices leave. A slow answer never overwrites a newer one.
  useEffect(() => {
    if (draftString === applied) return;
    let current = true;
    const timer = setTimeout(() => {
      countProducts(categoryId, draftString)
        .then((n) => current && setShown(n))
        .catch(() => {}); // keep the last number: "Show" still works
    }, 250);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [categoryId, draftString, applied]);

  const shownCount = draftString === applied ? total : shown;

  function open() {
    setDraft(toDraft(query)); // a drawer closed without "Show" starts from what the page shows
    setShown(total);
    dialog.current?.showModal();
  }

  function go(queryString: string) {
    dialog.current?.close();
    router.push(queryString ? `${pathname}?${queryString}` : pathname);
  }

  function apply() {
    go(draftString);
  }

  // "Clear all" does not wait for "Show": the drawer resets and the unfiltered list shows at once (sort back to Newest).
  function clearAll() {
    setDraft(CLEARED);
    go("");
  }

  return (
    <>
      <div className="sticky top-(--header-h) z-10 flex items-center justify-between gap-4 border-y border-line bg-white px-gutter">
        <p className="text-ui" aria-live="polite">
          {count(total)}
        </p>
        <button
          type="button"
          onClick={open}
          aria-haspopup="dialog"
          className="flex min-h-tap cursor-pointer items-center text-ui font-medium uppercase focus-visible:outline-2 focus-visible:outline-black"
        >
          Filter &amp; Sort{active > 0 && ` (${active})`}
        </button>
      </div>

      {/* Full screen on a phone, 510 px from the right on a laptop (--drawer-w). A modal <dialog>: focus stays
          inside, Escape closes it, a tap outside closes it. */}
      <dialog
        ref={dialog}
        aria-labelledby={title}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="fixed inset-y-0 my-0 mr-0 ml-auto h-dvh max-h-none w-(--drawer-w) max-w-none translate-x-full overflow-hidden bg-white p-0 text-black backdrop:bg-(--overlay) transition-[translate,display,overlay] transition-discrete duration-(--dur-drawer) ease-drawer open:translate-x-0 starting:open:translate-x-full"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between px-gutter">
            <h2 id={title} className="py-3 text-section font-medium uppercase">
              Filter &amp; Sort
            </h2>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              aria-label="Close"
              className="-mr-3 flex size-tap cursor-pointer items-center justify-center focus-visible:outline-2 focus-visible:outline-black"
            >
              <X size={20} strokeWidth={1.25} aria-hidden />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-gutter pb-6">
            <fieldset className="border-b border-line pb-4">
              <legend className="py-3 text-label font-medium">Sort by</legend>
              {SORTS.map((sort) => (
                <label key={sort} className="flex min-h-tap cursor-pointer items-center gap-3 text-body">
                  <input
                    type="radio"
                    name="sort"
                    value={sort}
                    checked={draft.sort === sort}
                    onChange={() => setDraft({ ...draft, sort })}
                    className="size-5 accent-black"
                  />
                  {SORT_LABELS[sort]}
                </label>
              ))}
            </fieldset>

            <div className="border-b border-line">
              <label className="flex min-h-tap cursor-pointer items-center justify-between gap-3 py-2 text-body">
                In stock only
                <input
                  type="checkbox"
                  role="switch"
                  checked={draft.inStockOnly}
                  onChange={(e) => setDraft({ ...draft, inStockOnly: e.target.checked })}
                  className="relative h-6 w-11 shrink-0 cursor-pointer appearance-none rounded-sm bg-line transition-colors duration-(--dur-fast) after:absolute after:top-0.5 after:left-0.5 after:size-5 after:bg-white after:transition-transform after:duration-(--dur-fast) checked:bg-black checked:after:translate-x-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                />
              </label>
            </div>

            {options.sizes.length > 0 && (
              <details open className="border-b border-line pb-4">
                <summary className="flex min-h-tap cursor-pointer items-center text-label font-medium">
                  Size
                </summary>
                <ul className="flex flex-wrap gap-(--size-gap)">
                  {options.sizes.map((size) => (
                    <li key={size}>
                      <label className="relative flex h-11 min-w-14 cursor-pointer items-center justify-center px-3 text-ui">
                        <input
                          type="checkbox"
                          checked={draft.sizes.includes(size)}
                          onChange={() => setDraft({ ...draft, sizes: toggle(draft.sizes, size) })}
                          className="peer absolute inset-0 size-full cursor-pointer appearance-none border border-line checked:border-black checked:bg-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                        />
                        <span className="pointer-events-none relative peer-checked:text-white">{size}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              </details>
            )}

            {options.fits.length > 0 && (
              <details open className="border-b border-line pb-2">
                <summary className="flex min-h-tap cursor-pointer items-center text-label font-medium">
                  Fit
                </summary>
                <ul>
                  {options.fits.map((fit) => (
                    <li key={fit.id}>
                      <label className="flex min-h-tap cursor-pointer items-center gap-3 text-body">
                        <input
                          type="checkbox"
                          checked={draft.fitIds.includes(fit.id)}
                          onChange={() => setDraft({ ...draft, fitIds: toggle(draft.fitIds, fit.id) })}
                          className="size-5 accent-black"
                        />
                        <span className="min-w-0 break-words">{fit.name}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              </details>
            )}

            <details open className="pb-2">
              <summary className="flex min-h-tap cursor-pointer items-center text-label font-medium">
                Price range (LKR)
              </summary>
              <div className="grid grid-cols-2 gap-3">
                <TextField
                  id="filter-min"
                  label="Min"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={8}
                  placeholder="0"
                  value={draft.min}
                  onChange={(e) => setDraft({ ...draft, min: e.target.value.replace(/\D/g, "") })}
                />
                <TextField
                  id="filter-max"
                  label="Max"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={8}
                  placeholder="Any"
                  value={draft.max}
                  onChange={(e) => setDraft({ ...draft, max: e.target.value.replace(/\D/g, "") })}
                />
              </div>
            </details>
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-line bg-white p-gutter">
            <Button variant="secondary" onClick={clearAll}>
              Clear all
            </Button>
            <Button onClick={apply}>Show {count(shownCount)}</Button>
          </div>
        </div>
      </dialog>
    </>
  );
}
