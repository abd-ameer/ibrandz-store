"use client";

import { ChevronDown, ShoppingBag } from "lucide-react";
import Link from "next/link";
import type { ShopCategory } from "@/core/shop/categories";
import { categoryPath } from "@/core/shop/paths";
import { PhoneMenu } from "./phone-menu";
import { TRACK_PATH } from "./shop-content";
import { Wordmark } from "./wordmark";

// DES-010. Phone (under 1024 px): menu, wordmark, bag. Laptop: categories, wordmark, Track order, bag.
// No search, wishlist or account (DEC-039, DEC-012). Does not read the address, so it can also be the
// placeholder while the categories load.

/** After this many links the rest go under "More" (DES-010). */
const LINKS_IN_ROW = 6;

const link =
  "flex h-tap items-center justify-center text-ui whitespace-nowrap hover:underline focus-visible:outline-2 focus-visible:outline-current";

function closeMore(element: HTMLElement) {
  element.closest("details")?.removeAttribute("open");
}

export function HeaderView({
  categories,
  transparent = false,
}: Readonly<{ categories: ShopCategory[]; transparent?: boolean }>) {
  const inRow = categories.slice(0, LINKS_IN_ROW);
  const more = categories.slice(LINKS_IN_ROW);

  return (
    <header
      data-shop-header
      data-transparent={transparent}
      className={`sticky top-0 z-20 grid h-(--header-h) grid-cols-[1fr_auto_1fr] items-center gap-2 px-gutter transition-colors duration-(--dur-fast) ${
        transparent ? "bg-transparent text-white" : "bg-white text-black"
      }`}
    >
      <div className="flex min-w-0 items-center">
        <PhoneMenu categories={categories} />
        <nav aria-label="Categories" className="hidden min-w-0 items-center gap-4 lg:flex">
          {inRow.map((category) => (
            <Link key={category.id} href={categoryPath(category.slug)} className={`${link} min-w-0`}>
              <span className="max-w-24 truncate">{category.name}</span>
            </Link>
          ))}
          {more.length > 0 && (
            <details className="relative">
              <summary className={`${link} cursor-pointer list-none gap-1`}>
                More
                <ChevronDown size={16} strokeWidth={1.25} aria-hidden />
              </summary>
              <ul className="absolute top-full left-0 max-h-[60dvh] min-w-44 overflow-y-auto border border-line bg-white px-4 py-2 text-black">
                {more.map((category) => (
                  <li key={category.id}>
                    <Link
                      href={categoryPath(category.slug)}
                      onClick={(e) => closeMore(e.currentTarget)}
                      className={`${link} justify-start`}
                    >
                      {category.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </nav>
      </div>

      <Wordmark />

      <div className="flex items-center justify-end gap-4">
        <Link href={TRACK_PATH} className={`${link} hidden lg:flex`}>
          Track order
        </Link>
        {/* P4: opens the cart drawer and shows the number next to the bag (hidden while it is 0). */}
        <button
          type="button"
          aria-label="Cart, 0 items"
          className="-mr-3 flex size-tap items-center justify-center focus-visible:outline-2 focus-visible:outline-current"
        >
          <ShoppingBag size={20} strokeWidth={1.25} aria-hidden />
        </button>
      </div>
    </header>
  );
}
