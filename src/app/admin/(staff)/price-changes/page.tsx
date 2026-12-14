import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ForbiddenError, requireRole } from "@/core/auth/require-role";
import { listPriceChangeProducts, listPriceChanges } from "@/core/catalog/price-changes";
import { formatLKR } from "@/core/money";
import { Button } from "@/ui/button";
import { Select } from "@/ui/select";

// Session-dependent and may redirect, so navigation here is never instant (dev validation off).
export const instant = false;

export const metadata: Metadata = { title: "Price changes" };

const when = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Colombo",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

// Price change history (FR-ADM-010): the whole store, newest first, or one product with ?product=<id>.
// Owner only (01 §4). A Store Manager opening this address is refused by requireRole() (which logs the
// refusal as DENIED) and sees no prices; listPriceChanges() checks the role again.
async function owner() {
  await connection(); // per request: reading a session needs the current time
  try {
    return await requireRole("prices.history");
  } catch (err) {
    if (!(err instanceof ForbiddenError)) throw err;
    if (err.reason === "NO_SESSION") redirect("/admin/login");
    return null;
  }
}

export default async function PriceChangesPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string | string[] }>;
}) {
  const actor = await owner();
  if (!actor)
    return (
      <Shell>
        <p role="alert" className="text-body" data-testid="access-refused">
          Only the Owner can see price changes.
        </p>
      </Shell>
    );

  const { product } = await searchParams;
  const productId = typeof product === "string" && product ? product : undefined;
  const [changes, products] = await Promise.all([
    listPriceChanges(actor, { productId }),
    listPriceChangeProducts(actor),
  ]);
  return (
    <Shell>
      <form method="get" className="flex flex-col gap-3 md:flex-row md:items-end">
        <Select
          id="product"
          name="product"
          label="Product"
          defaultValue={productId ?? ""}
          className="md:w-80"
        >
          <option value="">All products</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
        <Button type="submit" variant="secondary" className="self-start md:self-auto">
          Show
        </Button>
      </form>
      {changes.length === 0 ? (
        <p className="text-body text-grey-text">No price changes yet.</p>
      ) : (
        <ul className="flex flex-col border-t border-line">
          {changes.map((c) => (
            <li
              key={c.id}
              className="flex flex-col gap-1 border-b border-line py-4"
              data-testid="price-change"
            >
              <Link
                href={`/admin/products/${c.productId}`}
                className="inline-flex min-h-tap items-center self-start break-words text-body font-medium underline"
              >
                {c.productName}
              </Link>
              <p className="text-body">
                {formatLKR(c.oldPrice)} → {formatLKR(c.newPrice)}
              </p>
              <p className="text-label text-grey-text">
                {c.staffName} · {when.format(c.createdAt)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-gutter py-12">
      <div className="flex flex-col gap-2">
        <p className="text-[18px] font-bold uppercase tracking-logo">I-BRANDZ</p>
        <Link href="/admin" className="inline-flex min-h-tap items-center self-start text-body underline">
          Admin home
        </Link>
      </div>
      <h1 className="text-title font-medium">Price changes</h1>
      {children}
    </main>
  );
}
