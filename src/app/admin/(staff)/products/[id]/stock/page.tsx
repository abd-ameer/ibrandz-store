import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ADJUST_REASONS } from "@/core/stock/adjust-reasons";
import { getLowStockThreshold, stockLevel } from "@/core/stock/low-stock";
import { getProductStock } from "@/core/stock/product-stock";
import { PageHeader } from "../../_components/page-header";
import { StockRowForm } from "./stock-row-form";
import { stockStaff } from "./stock-staff";

export const instant = false;

export const metadata: Metadata = { title: "Stock" };

// A product's stock page (FR-INV-006, FR-MKT-005, 08 §4): every variant's stock and waiting count, and
// Adjust stock with a reason. Both roles. The history is not shown here (FR-INV-002): it has its own page.
// Enabled rows at 0 are marked Sold out, from 1 to the store threshold Low stock (FR-ADM-007, FR-INV-012).
export default async function ProductStockPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await stockStaff();
  const { id } = await params;
  const product = await getProductStock(actor, id);
  if (!product) notFound();
  const threshold = await getLowStockThreshold();
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-gutter py-12">
      <PageHeader
        title={`Stock: ${product.name}`}
        back={`/admin/products/${encodeURIComponent(product.id)}`}
        backLabel="Back to product"
      />
      {/* FR-INV-002: the history has its own page, never inline here. It calls requireRole("stock.history"). */}
      <Link
        href={`/admin/products/${encodeURIComponent(product.id)}/stock/history`}
        className="inline-flex min-h-tap items-center self-start text-body underline"
      >
        Stock history
      </Link>
      <p className="text-label text-grey-text">
        Change a number with - and + or type the new stock, pick a reason, then Save. Stock never goes below
        0.
      </p>
      {product.variants.length === 0 ? (
        <p className="text-body">This product has no sizes and colours yet.</p>
      ) : (
        <ul className="flex flex-col border-t border-line">
          {product.variants.map((v) => (
            <li key={v.id} className="flex flex-col gap-4 border-b border-line py-5" data-testid="stock-row">
              <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                <div className="flex min-w-0 flex-col gap-1">
                  <h2 className="break-words text-body font-medium">{v.label}</h2>
                  <p className="break-all text-label text-grey-text">
                    {v.sku}
                    {!v.enabled && " · Off"}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1 text-right">
                  <p className="text-body font-medium" data-testid="stock-count">
                    {v.stock} in stock
                  </p>
                  <StockMark level={stockLevel(v, threshold)} />
                  {/* FR-MKT-005: a count only, never who is waiting. */}
                  {v.waiting > 0 && (
                    <p className="text-label" data-testid="waiting-count">
                      {v.waiting} waiting
                    </p>
                  )}
                </div>
              </div>
              <StockRowForm variantId={v.id} label={v.label} stock={v.stock} reasons={ADJUST_REASONS} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

/** 11 §6.8: 10 px uppercase, black, like "SOLD OUT" on the shop. */
function StockMark({ level }: { level: ReturnType<typeof stockLevel> }) {
  if (!level) return null;
  return (
    <p className="text-micro font-medium text-black uppercase" data-testid="stock-mark">
      {level === "soldOut" ? "Sold out" : "Low stock"}
    </p>
  );
}
