import Link from "next/link";
import { categoryPath } from "@/core/shop/paths";
import { navigationCategories } from "../_components/categories";
import { GLASS_BUTTON } from "./glass-link";

// DES-020 row 1: one or two glass buttons linking to categories (the first two). Read per request.
export async function HeroLinks() {
  const categories = await navigationCategories();
  if (categories.length === 0) return null;
  return (
    <div className="mt-8 flex flex-wrap justify-center gap-2">
      {categories.slice(0, 2).map((c) => (
        <Link key={c.id} href={categoryPath(c.slug)} className={GLASS_BUTTON}>
          Shop {c.name}
        </Link>
      ))}
    </div>
  );
}
