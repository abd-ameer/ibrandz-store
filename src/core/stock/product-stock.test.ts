// FR-MKT-005, FR-INV-006: the stock page's data and waiting counts, on the real Postgres (never mocks).
import { afterAll, describe, expect, it } from "vitest";
import type { SessionStaff } from "../auth/session";
import type { AlertStatus } from "../generated/prisma/enums";
import { createTestProduct, deleteTestProducts } from "../test/product";
import { createTestStaff, deleteTestStaff, testDb } from "../test/staff";
import { getProductStock } from "./product-stock";
import { waitingCounts } from "./waiting-counts";

const productIds: string[] = [];
const staffIds: string[] = [];
afterAll(async () => {
  await deleteTestProducts(productIds);
  await deleteTestStaff(staffIds);
});

async function actor(): Promise<SessionStaff> {
  const s = await createTestStaff();
  staffIds.push(s.id);
  return { sessionId: "test", staffId: s.id, name: s.name, email: s.email, role: s.role };
}

async function product() {
  const p = await createTestProduct({ sizes: ["M", "L"], colours: ["Black", "White"] });
  productIds.push(p.id);
  return p;
}

const EMAIL = "waiting-customer@example.com";

async function alerts(variantId: string, statuses: AlertStatus[]) {
  await testDb().alert.createMany({
    data: statuses.map((status, i) => ({
      email: `${i}-${EMAIL}`,
      emailLower: `${i}-${EMAIL}`,
      variantId,
      status,
    })),
  });
}

describe("FR-MKT-005 waiting counts", () => {
  it("FR-MKT-005: counts only active and due alerts, never sent, expired or stopped ones", async () => {
    const p = await product();
    const [blackM, blackL] = p.variants;
    await alerts(blackM.id, ["ACTIVE", "ACTIVE", "DUE", "SENT", "EXPIRED", "STOPPED"]);
    await alerts(blackL.id, ["SENT"]);
    const counts = await waitingCounts(p.variants.map((v) => v.id));
    expect(counts.get(blackM.id)).toBe(3);
    expect(counts.has(blackL.id)).toBe(false);
    expect(await waitingCounts([])).toEqual(new Map());
  });

  it("FR-MKT-005: the stock page data shows 4 waiting for White / L and never an email", async () => {
    const p = await product();
    const whiteL = p.variants.find((v) => v.colour === "White" && v.size === "L")!;
    await alerts(whiteL.id, ["ACTIVE", "ACTIVE", "ACTIVE", "ACTIVE", "SENT"]);
    for (const role of ["STORE_MANAGER", "OWNER"] as const) {
      const stock = await getProductStock({ ...(await actor()), role }, p.id);
      const row = stock!.variants.find((v) => v.id === whiteL.id)!;
      expect(row).toMatchObject({ label: "White / L", waiting: 4 });
      expect(JSON.stringify(stock)).not.toContain("@");
    }
  });
});

describe("FR-INV-006 product stock page data", () => {
  it("FR-INV-006: every variant by colour then size, with SKU, stock and the switched-off ones", async () => {
    const p = await product();
    await testDb().variant.update({ where: { id: p.variants[1].id }, data: { enabled: false } });
    const stock = await getProductStock(await actor(), p.id);
    expect(stock!.name).toBe(p.name);
    expect(stock!.variants.map((v) => v.label)).toEqual(["Black / M", "Black / L", "White / M", "White / L"]);
    expect(stock!.variants[0]).toMatchObject({ sku: p.variants[0].sku, stock: 0, enabled: true, waiting: 0 });
    expect(stock!.variants[1].enabled).toBe(false);
    expect(await getProductStock(await actor(), "nope")).toBeNull();
  });
});
