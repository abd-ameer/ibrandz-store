"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Staff nav: a Catalog group and a Stock group. It only offers the links: every page and action checks the role
// itself (FR-ROL-001). Wraps on a 360 px phone, 44 px tap targets (FR-ADM-011).
type NavLink = { href: string; label: string };

const CATALOG: readonly NavLink[] = [
  { href: "/admin/products", label: "Products" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/fits", label: "Fits" },
  { href: "/admin/size-charts", label: "Size charts" },
];
const PRICE_CHANGES: NavLink = { href: "/admin/price-changes", label: "Price changes" }; // FR-ADM-010: Owner only
// 08 §4: both roles. Receive stock is p3b-06 (FR-INV-007).
const STOCK: readonly NavLink[] = [
  { href: "/admin/stock/shop-sale", label: "Record shop sale" },
  { href: "/admin/stock/receive", label: "Receive stock" },
  { href: "/admin/settings/stock", label: "Low-stock threshold" },
];

export function AdminNav({ showPriceChanges }: { showPriceChanges: boolean }) {
  const path = usePathname();
  return (
    <div className="border-b border-line">
      <NavGroup name="Catalog" links={showPriceChanges ? [...CATALOG, PRICE_CHANGES] : CATALOG} path={path} />
      <NavGroup name="Stock" links={STOCK} path={path} />
    </div>
  );
}

function NavGroup({ name, links, path }: { name: string; links: readonly NavLink[]; path: string }) {
  return (
    <nav aria-label={name} className="mx-auto flex w-full max-w-3xl flex-wrap items-center gap-x-6 px-gutter">
      <span aria-hidden className="text-micro font-medium text-grey-text uppercase">
        {name}
      </span>
      <ul className="flex flex-wrap gap-x-6">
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
