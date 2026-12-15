import type { Metadata } from "next";
import { PageHeader } from "../../products/_components/page-header";
import { StockGridPicker } from "../../_components/stock-grid";
import { receiveGridAction, receiveStockAction, searchReceiveProductsAction } from "./actions";
import { receiveStaff } from "./receive-staff";

export const instant = false;

export const metadata: Metadata = { title: "Receive stock" };

// Receive stock (FR-INV-007, 08 §4): the Record shop sale grid in "add" mode. Tap a box to add 1 to the
// delivery (no stock cap), any number of products, one Save: every line is "New stock arrived" with one
// receipt ID. Both roles.
export default async function ReceiveStockPage() {
  await receiveStaff();
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-gutter py-12">
      <PageHeader title="Receive stock" back="/admin" backLabel="Back to admin home" />
      <p className="text-label text-grey-text">
        Find a product, tap a box once for each piece that arrived, then Save delivery. Add pieces of other
        products to the same delivery before saving.
      </p>
      <StockGridPicker
        search={searchReceiveProductsAction}
        loadGrid={receiveGridAction}
        save={receiveStockAction}
        cap={false}
        listTitle="This delivery"
        saveLabel="Save delivery"
      />
    </main>
  );
}
