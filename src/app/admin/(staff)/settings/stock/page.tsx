import type { Metadata } from "next";
import Link from "next/link";
import { getLowStockThreshold } from "@/core/stock/low-stock";
import { ThresholdForm } from "./threshold-form";
import { thresholdStaff } from "./threshold-staff";

// Session-dependent and may redirect, so navigation here is never instant (dev validation off).
export const instant = false;

export const metadata: Metadata = { title: "Stock settings" };

// Settings → Stock (FR-ADM-007): the store's low-stock threshold. Both roles (01 §4, "stock.lowThreshold").
export default async function StockSettingsPage() {
  await thresholdStaff();
  const threshold = await getLowStockThreshold();
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-gutter py-12">
      <Link href="/admin" className="inline-flex min-h-tap items-center self-start text-body underline">
        Admin home
      </Link>
      <h1 className="text-title font-medium">Settings · Stock</h1>
      <section className="flex flex-col gap-4" aria-labelledby="low-stock">
        <h2 id="low-stock" className="text-section font-medium uppercase">
          Low stock
        </h2>
        <p className="text-body text-grey-text">
          A size and colour with 1 up to this many left shows as low stock. With 0 left it shows as sold
          out. One number for the whole store.
        </p>
        <ThresholdForm threshold={threshold} />
      </section>
    </main>
  );
}
