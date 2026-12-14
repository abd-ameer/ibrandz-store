import type { Metadata } from "next";
import Link from "next/link";
import { listProducts } from "@/core/catalog/products";
import { formatLKR } from "@/core/money";
import { NoPhotoNotes } from "./_components/no-photo-notes";
import { PageHeader } from "./_components/page-header";
import { staffMember } from "./_components/staff-member";

// Session-dependent and may redirect, so navigation here is never instant (dev validation off).
export const instant = false;

export const metadata: Metadata = { title: "Products" };

// FR-CAT-011: filter by status with ?status=draft or ?status=published.
const FILTERS = [
  { key: undefined, label: "All" },
  { key: "draft", label: "Draft", status: "DRAFT" },
  { key: "published", label: "Published", status: "PUBLISHED" },
] as const;

// Products (FR-CAT-004, 08 §4). Owner and Store Manager (01 §4). No Delete anywhere (CR-016).
export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string | string[] }>;
}) {
  const actor = await staffMember();
  const { status: param } = await searchParams;
  const filter = FILTERS.find((f) => f.key === param) ?? FILTERS[0];
  const products = await listProducts(actor, { status: "status" in filter ? filter.status : undefined });
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-gutter py-12">
      <PageHeader title="Products" back="/admin" backLabel="Admin home" />
      <Link
        href="/admin/products/new"
        className="inline-flex h-btn items-center self-start bg-black px-6 text-ui font-medium uppercase text-white hover:bg-black-hover"
      >
        Add product
      </Link>
      <nav aria-label="Filter by status">
        <ul className="flex flex-wrap gap-x-6">
          {FILTERS.map((f) => (
            <li key={f.label}>
              <Link
                href={f.key ? `/admin/products?status=${f.key}` : "/admin/products"}
                aria-current={f === filter ? "page" : undefined}
                className={`inline-flex min-h-tap min-w-tap items-center text-body ${f === filter ? "font-medium underline" : ""}`}
              >
                {f.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {products.length === 0 ? (
        <p className="text-body text-grey-text">
          {filter.key ? `No ${filter.label.toLowerCase()} products.` : "No products yet."}
        </p>
      ) : (
        <ul className="flex flex-col border-t border-line">
          {products.map((p) => (
            <li key={p.id} className="border-b border-line" data-testid="product-row">
              <Link
                href={`/admin/products/${p.id}`}
                className="flex min-h-tap flex-col gap-1 py-4 md:flex-row md:items-center md:justify-between md:gap-4"
              >
                <span className="min-w-0 break-words text-body font-medium underline">{p.name}</span>
                <span className="text-label text-grey-text">
                  {p.category} · {formatLKR(p.price)} · {p.status === "PUBLISHED" ? "Published" : "Draft"}
                </span>
              </Link>
              {p.noPhotoColours.length > 0 && (
                <div className="flex flex-col gap-1 pb-4">
                  <NoPhotoNotes colours={p.noPhotoColours} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
