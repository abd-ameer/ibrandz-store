// FR-INV-003: product search and the colour-by-size stock grid, on the real Postgres from docker compose.
import { afterAll, describe, expect, it } from "vitest";
import type { SessionStaff } from "../auth/session";
import { createTestProduct, deleteTestProducts } from "../test/product";
import { createTestStaff, deleteTestStaff, testDb } from "../test/staff";
import { applyStockMovement } from "./apply-stock-movement";
import { getStockGrid, searchStockProducts } from "./stock-grid";

const productIds: string[] = [];
const staffIds: string[] = [];
afterAll(async () => {
  await deleteTestProducts(productIds);
  await deleteTestStaff(staffIds);
});

async function manager(): Promise<SessionStaff> {
  const staff = await createTestStaff({ name: "Nimal Perera" });
  staffIds.push(staff.id);
  return { sessionId: "test", staffId: staff.id, name: staff.name, email: staff.email, role: staff.role };
}

describe("FR-INV-003 search and grid", () => {
  it("FR-INV-003: search shows matches from 2 characters, by name or SKU, Draft and Published", async () => {
    const actor = await manager();
    const draft = await createTestProduct({ sizes: ["M"], colours: ["Black"] });
    const published = await createTestProduct({ sizes: ["M"], colours: ["Black"] });
    productIds.push(draft.id, published.id);
    await testDb().product.update({ where: { id: published.id }, data: { status: "PUBLISHED" } });
    const tag = draft.name.split(" ").at(-1)!; // "Test product <tag>"

    expect(await searchStockProducts(actor, tag.slice(0, 1))).toEqual([]);
    expect(await searchStockProducts(actor, " ")).toEqual([]);

    const byName = await searchStockProducts(actor, tag.toUpperCase());
    expect(byName).toEqual([{ id: draft.id, name: draft.name, draft: true }]);

    const sku = published.variants[0].sku.toLowerCase();
    expect(await searchStockProducts(actor, sku)).toEqual([
      { id: published.id, name: published.name, draft: false },
    ]);
  });

  it('FR-INV-003: colours as rows, sizes as columns, stock per box; switched-off boxes show "-"', async () => {
    const actor = await manager();
    const p = await createTestProduct({ sizes: ["M", "L"], colours: ["Black", "Navy"] });
    productIds.push(p.id);
    const find = (colour: string, size: string) =>
      p.variants.find((v) => v.colour === colour && v.size === size)!.id;
    await testDb().$transaction((tx) =>
      applyStockMovement(tx, {
        variantId: find("Black", "M"),
        change: 4,
        reason: "INITIAL_IMPORT",
        staffId: null,
      }),
    );
    await testDb().variant.update({ where: { id: find("Navy", "L") }, data: { enabled: false } });

    const grid = await getStockGrid(actor, p.id);
    expect(grid).toEqual({
      id: p.id,
      name: p.name,
      sizes: ["M", "L"],
      rows: [
        {
          colour: "Black",
          cells: [
            { size: "M", label: "Black / M", variantId: find("Black", "M"), stock: 4 },
            { size: "L", label: "Black / L", variantId: find("Black", "L"), stock: 0 },
          ],
        },
        {
          colour: "Navy",
          cells: [
            { size: "M", label: "Navy / M", variantId: find("Navy", "M"), stock: 0 },
            { size: "L", label: "Navy / L", variantId: null, stock: null },
          ],
        },
      ],
    });
    expect(await getStockGrid(actor, "no-such-product")).toBeNull();
  });
});
