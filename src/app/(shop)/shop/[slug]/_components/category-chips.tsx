import Link from "next/link";
import type { ShopCategory } from "@/core/shop/categories";
import { categoryPath } from "@/core/shop/paths";

/** DES-031: links between the category pages. On a phone the row scrolls sideways. No "All" chip. */
export function CategoryChips({ categories, current }: { categories: ShopCategory[]; current: string }) {
  return (
    <nav aria-label="Shop categories" className="overflow-x-auto">
      <ul className="flex w-max gap-4 px-gutter">
        {categories.map(({ id, name, slug }) => (
          <li key={id}>
            <Link
              href={categoryPath(slug)}
              aria-current={id === current ? "page" : undefined}
              className={`flex min-h-tap min-w-tap items-center justify-center py-2 text-ui whitespace-nowrap ${
                id === current ? "font-medium text-black" : "text-grey-text"
              }`}
            >
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
