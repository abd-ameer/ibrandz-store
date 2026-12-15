import Link from "next/link";
import { categoryPath } from "@/core/shop/paths";
import { navigationCategories } from "./categories";

// The footer's Shop links. Read per request, so this is the only part of the footer that streams in;
// the rest (including the sign-up form, FR-MKT-007) is in the static shell and exists once in the HTML.
const link = "flex min-h-tap items-center hover:underline";

export async function ShopFooterLinks() {
  const categories = await navigationCategories();
  return (
    <ul>
      {categories.map((category) => (
        <li key={category.id}>
          <Link href={categoryPath(category.slug)} className={`${link} break-words`}>
            {category.name}
          </Link>
        </li>
      ))}
    </ul>
  );
}
