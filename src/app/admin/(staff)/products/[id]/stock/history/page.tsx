import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { listStockMovements } from "@/core/stock/history";
import { isStockReason, STOCK_REASONS } from "@/core/stock/reasons";
import { Button } from "@/ui/button";
import { Select } from "@/ui/select";
import { PageHeader } from "../../../_components/page-header";
import { historyStaff } from "./history-staff";

export const instant = false;

export const metadata: Metadata = { title: "Stock history" };

const when = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Colombo",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

type Search = { variant?: string | string[]; reason?: string | string[]; cursor?: string | string[] };

function one(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" && value ? value : undefined;
}

// A product's stock history (FR-INV-002, 08 §4): its own page, reached from the stock page's "Stock history"
// link, never inline. Both roles. Read only: nothing here writes. Newest first, filter by variant and reason
// (a GET form), 50 a page. A table on a laptop, stacked rows on a phone (FR-ADM-011).
export default async function StockHistoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Search>;
}) {
  const actor = await historyStaff();
  const { id } = await params;
  const search = await searchParams;
  const variantId = one(search.variant);
  const reasonValue = one(search.reason);
  const reason = reasonValue && isStockReason(reasonValue) ? reasonValue : undefined;
  const cursor = one(search.cursor);
  const history = await listStockMovements(actor, { productId: id, variantId, reason, cursor });
  if (!history) notFound();

  const base = `/admin/products/${encodeURIComponent(history.product.id)}/stock/history`;
  const filters = new URLSearchParams({
    ...(variantId && { variant: variantId }),
    ...(reason && { reason }),
  });
  const filtered = variantId !== undefined || reason !== undefined;

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-gutter py-12">
      <PageHeader
        title={`Stock history: ${history.product.name}`}
        back={`/admin/products/${encodeURIComponent(history.product.id)}/stock`}
        backLabel="Back to stock"
      />
      <form method="get" action={base} className="flex flex-col gap-3 md:flex-row md:items-end">
        <Select
          id="variant"
          name="variant"
          label="Size and colour"
          defaultValue={variantId ?? ""}
          className="md:w-72"
        >
          <option value="">All sizes and colours</option>
          {history.variants.map((v) => (
            <option key={v.id} value={v.id}>
              {v.label ? `${v.label} (${v.sku})` : v.sku}
            </option>
          ))}
        </Select>
        <Select id="reason" name="reason" label="Reason" defaultValue={reason ?? ""} className="md:w-72">
          <option value="">All reasons</option>
          {STOCK_REASONS.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </Select>
        <Button type="submit" variant="secondary" className="self-start md:self-auto">
          Show
        </Button>
      </form>

      {history.movements.length === 0 ? (
        <p className="text-body text-grey-text">
          {filtered ? "No stock movements match these filters." : "No stock movements yet."}
        </p>
      ) : (
        <table className="w-full border-collapse text-left max-md:block">
          <thead className="text-label text-grey-text max-md:sr-only">
            <tr className="border-b border-line">
              {["When", "Size and colour", "Change", "Stock", "Reason", "Who", "Link", "Note"].map((h) => (
                <th key={h} scope="col" className="py-3 pr-4 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="text-body max-md:block max-md:border-t max-md:border-line">
            {history.movements.map((m) => (
              <tr
                key={m.id}
                data-testid="stock-movement"
                className="border-b border-line align-top max-md:flex max-md:flex-col max-md:gap-1 max-md:py-4"
              >
                <td className="py-3 pr-4 max-md:p-0 max-md:text-label max-md:text-grey-text">
                  {when.format(m.createdAt)}
                </td>
                <td className="py-3 pr-4 max-md:p-0">
                  <span className="block break-words font-medium">{m.variantLabel}</span>
                  <span className="block break-all text-label text-grey-text">{m.sku}</span>
                </td>
                <td className="py-3 pr-4 font-medium max-md:p-0" data-testid="movement-change">
                  <Phone>Change: </Phone>
                  {m.change > 0 ? `+${m.change}` : m.change}
                </td>
                <td className="whitespace-nowrap py-3 pr-4 max-md:p-0" data-testid="movement-stock">
                  <Phone>Stock: </Phone>
                  {m.stockBefore} → {m.stockAfter}
                </td>
                <td className="py-3 pr-4 max-md:p-0" data-testid="movement-reason">
                  {m.reasonLabel}
                </td>
                <td className="break-words py-3 pr-4 max-md:p-0" data-testid="movement-who">
                  <Phone>By </Phone>
                  {m.who}
                </td>
                <td className="break-all py-3 pr-4 max-md:p-0 max-md:empty:hidden">{m.link?.label}</td>
                <td className="break-words py-3 max-md:p-0 max-md:empty:hidden max-md:text-grey-text">
                  {m.note}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {(cursor || history.nextCursor) && (
        <nav aria-label="More stock history" className="flex flex-wrap gap-x-6">
          {cursor && (
            <Link
              href={filters.size ? `${base}?${filters}` : base}
              className="inline-flex min-h-tap items-center text-body underline"
            >
              Newest movements
            </Link>
          )}
          {history.nextCursor && (
            <Link
              href={`${base}?${new URLSearchParams([...filters, ["cursor", history.nextCursor]])}`}
              className="inline-flex min-h-tap items-center text-body underline"
            >
              Older movements
            </Link>
          )}
        </nav>
      )}
    </main>
  );
}

/** A label only a phone shows: on a laptop the table's column header says it. */
function Phone({ children }: { children: React.ReactNode }) {
  return <span className="text-grey-text md:hidden">{children}</span>;
}
