"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Catalog nav for staff pages. It only offers the links: every page and action checks the role itself
// (FR-ROL-001). Wraps on a 360 px phone, 44 px tap targets (FR-ADM-011).
const LINKS = [
  { href: "/admin/products", label: "Products" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/fits", label: "Fits" },
  { href: "/admin/size-charts", label: "Size charts" },
] as const;
const PRICE_CHANGES = { href: "/admin/price-changes", label: "Price changes" } as const; // FR-ADM-010: Owner only

export function AdminNav({ showPriceChanges }: { showPriceChanges: boolean }) {
  const path = usePathname();
  const links = showPriceChanges ? [...LINKS, PRICE_CHANGES] : LINKS;
  return (
    <nav aria-label="Catalog" className="border-b border-line">
      <ul className="mx-auto flex w-full max-w-3xl flex-wrap gap-x-6 px-gutter">
        {links.map(({ href, label }) => {
          const current = path === href || path.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className={`inline-flex min-h-tap min-w-tap items-center text-body ${current ? "font-medium underline" : ""}`}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
