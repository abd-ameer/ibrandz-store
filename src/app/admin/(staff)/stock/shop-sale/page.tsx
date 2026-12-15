import type { Metadata } from "next";
import { PageHeader } from "../../products/_components/page-header";
import { StockGridPicker } from "../../_components/stock-grid";
import { saleGridAction, saveShopSaleAction, searchSaleProductsAction } from "./actions";
import { saleStaff } from "./sale-staff";

export const instant = false;

export const metadata: Metadata = { title: "Record shop sale" };

// Record shop sale (FR-INV-003, 08 §4): search, colour-by-size grid, several items, one Save. Both roles.
// Only stock changes: no price, payment or customer (not a till).
export default async function ShopSalePage() {
  await saleStaff();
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
        listTitle="This sale"
        saveLabel="Save sale"
      />
    </main>
  );
}
