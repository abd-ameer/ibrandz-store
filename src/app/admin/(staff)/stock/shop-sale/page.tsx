import type { Metadata } from "next";
import { PageHeader } from "../../products/_components/page-header";
import { StockGridPicker } from "../../_components/stock-grid";
import { listRecentShopSales } from "@/core/stock/shop-sale";
import {
  checkShopSaleClashAction,
  saleGridAction,
  saveShopSaleAction,
  searchSaleProductsAction,
  undoShopSaleAction,
} from "./actions";
import { RecentSales } from "./recent-sales";
import { saleStaff } from "./sale-staff";

export const instant = false;

export const metadata: Metadata = { title: "Record shop sale" };

const time = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Colombo",
  hour: "2-digit",
  minute: "2-digit",
});

// Record shop sale (FR-INV-003, 08 §4): search, colour-by-size grid, several items, one Save. Both roles.
// Only stock changes: no price, payment or customer (not a till). A line over the stock asks who owns the
// missing pieces (FR-INV-004): Keep for online order, or Already sold in shop. Undo within 10 minutes: on the
// confirmation after Save, and in the "Last 10 minutes" list (own sales; the Owner sees everyone's, DEC-188).
export default async function ShopSalePage() {
  const actor = await saleStaff();
  const recent = await listRecentShopSales(actor);
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-gutter py-12">
      <PageHeader title="Record shop sale" back="/admin" backLabel="Back to admin home" />
      <p className="text-label text-grey-text">
        Find a product, tap a box once for each piece sold, then Save sale. Add pieces of other products to
        the same sale before saving.
      </p>
      <StockGridPicker
        search={searchSaleProductsAction}
        loadGrid={saleGridAction}
        save={saveShopSaleAction}
        cap
        checkClash={checkShopSaleClashAction}
        listTitle="This sale"
        saveLabel="Save sale"
        undo={undoShopSaleAction}
      />
      <RecentSales
        showSaver={actor.role === "OWNER"}
        undo={undoShopSaleAction}
        sales={recent.map((s) => ({
          id: s.id,
          savedAt: time.format(s.createdAt),
          undoUntil: time.format(s.undoUntil),
          savedBy: s.savedBy,
          pieces: s.pieces,
          lines: s.lines,
        }))}
      />
    </main>
  );
}
