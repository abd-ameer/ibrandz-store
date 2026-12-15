import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { applyStockMovement } from "../src/core/stock/apply-stock-movement";
import { createTestOrder, deleteTestOrders } from "../src/core/test/order";
import { createTestProduct, deleteTestProducts } from "../src/core/test/product";
import { createTestSession, createTestStaff, deleteTestStaff, testDb } from "../src/core/test/staff";

// Record shop sale (FR-INV-003) on a 375 px phone: search, tap boxes, Save, no sideways scroll, 44 px taps.
// The clash with a Paid order (FR-INV-004): Keep for online order, Already sold in shop.

async function signIn(context: BrowserContext, staffId: string) {
  await context.addCookies([
    // A Secure cookie must be added for an https URL; browsers still send it to http://localhost.
    {
      name: "__Host-ibz_admin",
      value: await createTestSession(staffId),
      url: "https://localhost:3000",
      httpOnly: true,
      secure: true,
      sameSite: "Strict",
    },
  ]);
}

async function expectNoSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

async function expectTapSize(page: Page, name: string) {
  const box = await page.getByRole("button", { name }).first().boundingBox();
  expect(box!.width).toBeGreaterThanOrEqual(44);
  expect(box!.height).toBeGreaterThanOrEqual(44);
}

async function give(variantId: string, stock: number) {
  await testDb().$transaction((tx) =>
    applyStockMovement(tx, { variantId, change: stock, reason: "INITIAL_IMPORT", staffId: null }),
  );
}

const stockOf = async (variantId: string) =>
  (await testDb().variant.findUniqueOrThrow({ where: { id: variantId } })).stock;

test("FR-INV-003 at 375 px search, tap boxes, Save, no sideways scroll", async ({ page, context }) => {
  await page.setViewportSize({ width: 375, height: 780 });
  const staff = await createTestStaff({ name: "E2E Shop Sale" });
  const shirt = await createTestProduct({ sizes: ["S", "M", "L", "XL", "XXL"], colours: ["Black", "White"] });
  const chino = await createTestProduct({ sizes: ["30", "32", "34"], colours: ["Navy"] });
  const blackM = shirt.variants.find((v) => v.colour === "Black" && v.size === "M")!;
  const blackL = shirt.variants.find((v) => v.colour === "Black" && v.size === "L")!;
  const whiteXL = shirt.variants.find((v) => v.colour === "White" && v.size === "XL")!;
  const navy32 = chino.variants.find((v) => v.size === "32")!;
  try {
    await give(blackM.id, 4);
    await give(blackL.id, 2);
    await give(navy32.id, 3);
    await testDb().variant.update({ where: { id: whiteXL.id }, data: { enabled: false } });
    await signIn(context, staff.id);

    // From the Stock group of the admin nav.
    await page.goto("/admin");
    await page
      .getByRole("navigation", { name: "Stock" })
      .getByRole("link", { name: "Record shop sale" })
      .click();
    await expect(page).toHaveURL(/\/admin\/stock\/shop-sale$/);
    await expect(page.getByRole("heading", { name: "Record shop sale" })).toBeVisible();

    // Matches from 2 characters (the tag at the end of the test product's name).
    const search = page.getByLabel("Product name or SKU");
    const shirtTag = shirt.name.split(" ").at(-1)!;
    await search.fill(shirtTag.slice(0, 1));
    await page.waitForTimeout(400);
    await expect(page.getByRole("list", { name: "Matching products" })).toHaveCount(0);
    await search.fill(shirtTag);
    const results = page.getByRole("list", { name: "Matching products" });
    await expect(results.getByRole("button")).toHaveText([`${shirt.name}Draft`]);
    await results.getByRole("button", { name: shirt.name }).click();

    // Colour-by-size grid: stock per box, switched-off box shows "-".
    const grid = page.getByTestId("stock-grid");
    await expect(grid.getByRole("heading", { name: shirt.name })).toBeVisible();
    await expect(
      grid.getByRole("group", { name: "White" }).getByLabel("White / XL: switched off"),
    ).toHaveText("XL-");
    await expect(grid.getByRole("group", { name: "Black" }).getByTestId("grid-box")).toHaveText([
      "S0",
      "M4",
      "L2",
      "XL0",
      "XXL0",
    ]);
    await expectTapSize(page, "Add one: Black / M, 4 in stock");
    await expectNoSidewaysScroll(page);

    // Black / M twice; Black / L three times is capped at its stock.
    await grid.getByRole("button", { name: /^Add one: Black \/ M,/ }).click();
    await grid.getByRole("button", { name: /^Add one: Black \/ M,/ }).click();
    for (let i = 0; i < 3; i++) await grid.getByRole("button", { name: /^Add one: Black \/ L,/ }).click();
    await expect(page.getByTestId("stock-grid-notice")).toHaveText(
      `${shirt.name} Black / L: Only 2 in stock`,
    );
    const lines = page.getByTestId("sale-line");
    await expect(lines).toHaveCount(2);
    await expect(page.getByLabel(`Quantity: ${shirt.name} Black / L`)).toHaveValue("2");

    // Remove Black / L; add Navy / 32 from another product with a typed quantity.
    await expectTapSize(page, `Remove: ${shirt.name} Black / L`);
    await page.getByRole("button", { name: `Remove: ${shirt.name} Black / L` }).click();
    await search.fill(chino.variants[0].sku.split("-").slice(0, 2).join("-"));
    await page
      .getByRole("list", { name: "Matching products" })
      .getByRole("button", { name: chino.name })
      .click();
    await expect(grid.getByRole("heading", { name: chino.name })).toBeVisible();
    await grid.getByRole("button", { name: /^Add one: Navy \/ 32,/ }).click();
    await page.getByLabel(`Quantity: ${chino.name} Navy / 32`).fill("2");
    await page.getByRole("button", { name: `Take one off: ${chino.name} Navy / 32` }).click();
    await expect(page.getByLabel(`Quantity: ${chino.name} Navy / 32`)).toHaveValue("1");
    await expect(page.getByRole("heading", { name: "This sale (3 pieces)" })).toBeVisible();
    await expectTapSize(page, `Add one: ${chino.name} Navy / 32`);
    await expectNoSidewaysScroll(page);

    // Save: one shop sale, two SHOP_SALE movements (-2, -1), the grid shows the new stock.
    await page.getByRole("button", { name: "Save sale" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Sale saved" })).toHaveText(
      "Sale saved: 3 pieces.",
    );
    await expect(lines).toHaveCount(0);
    await expect(grid.getByRole("button", { name: /^Add one: Navy \/ 32,/ })).toHaveAccessibleName(
      "Add one: Navy / 32, 2 in stock",
    );
    expect(await stockOf(blackM.id)).toBe(2);
    expect(await stockOf(blackL.id)).toBe(2);
    expect(await stockOf(navy32.id)).toBe(2);
    const moves = await testDb().stockMovement.findMany({
      where: { variantId: { in: [blackM.id, navy32.id] }, reason: "SHOP_SALE" },
      orderBy: { change: "asc" },
    });
    expect(moves.map((m) => m.change)).toEqual([-2, -1]);
    expect(moves[0].shopSaleId).toBeTruthy();
    expect(moves[1].shopSaleId).toBe(moves[0].shopSaleId);
    await expectNoSidewaysScroll(page);
  } finally {
    await deleteTestProducts([shirt.id, chino.id]);
    await deleteTestStaff([staff.id]);
  }
});

test("FR-INV-003 save a sale, Undo, stock is back", async ({ page, context }) => {
  await page.setViewportSize({ width: 375, height: 780 });
  const staff = await createTestStaff({ name: "E2E Shop Undo" });
  const shirt = await createTestProduct({ sizes: ["M", "L"], colours: ["Black"] });
  const blackM = shirt.variants.find((v) => v.size === "M")!;
  const blackL = shirt.variants.find((v) => v.size === "L")!;
  try {
    await give(blackM.id, 4);
    await give(blackL.id, 3);
    await signIn(context, staff.id);
    await page.goto("/admin/stock/shop-sale");
    const recent = page.getByTestId("recent-sales");
    await expect(recent.getByText("No sales to undo.")).toBeVisible();

    const search = page.getByLabel("Product name or SKU");
    await search.fill(shirt.name.split(" ").at(-1)!);
    await page
      .getByRole("list", { name: "Matching products" })
      .getByRole("button", { name: shirt.name })
      .click();
    const grid = page.getByTestId("stock-grid");
    const save = async (size: "M" | "L", times: number) => {
      for (let i = 0; i < times; i++) {
        await grid.getByRole("button", { name: new RegExp(`^Add one: Black / ${size},`) }).click();
      }
      await page.getByRole("button", { name: "Save sale" }).click();
    };

    // Save Black / M x2: the confirmation has Undo, and the sale is in "Last 10 minutes".
    await save("M", 2);
    await expect(page.getByRole("status").filter({ hasText: "Sale saved" })).toHaveText(
      "Sale saved: 2 pieces.",
    );
    expect(await stockOf(blackM.id)).toBe(2);
    await expect(recent.getByTestId("recent-sale")).toHaveCount(1);
    await expect(recent.getByTestId("recent-sale")).toContainText(`2 × ${shirt.name} Black / M`);
    await expectTapSize(page, "Undo");
    await expectNoSidewaysScroll(page);

    // Undo on the confirmation: stock is back, the grid shows it, the list is empty.
    // (The list's buttons are named "Undo sale of …"; the confirmation's is just "Undo".)
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Sale undone" })).toHaveText(
      "Sale undone: 2 pieces back in stock.",
    );
    await expect(grid.getByRole("button", { name: /^Add one: Black \/ M,/ })).toHaveAccessibleName(
      "Add one: Black / M, 4 in stock",
    );
    await expect(recent.getByText("No sales to undo.")).toBeVisible();
    expect(await stockOf(blackM.id)).toBe(4);
    const undone = await testDb().stockMovement.findMany({
      where: { variantId: blackM.id, reason: "SHOP_SALE_UNDONE" },
    });
    expect(undone.map((m) => m.change)).toEqual([2]);

    // Save Black / L, then undo it from the "Last 10 minutes" list.
    await save("L", 1);
    await expect(page.getByRole("status").filter({ hasText: "Sale saved" })).toHaveText(
      "Sale saved: 1 piece.",
    );
    expect(await stockOf(blackL.id)).toBe(2);
    await recent.getByRole("button", { name: /^Undo sale of / }).click();
    await expect(page.getByTestId("recent-sales-answer")).toHaveText("Sale undone: 1 piece back in stock.");
    await expect(recent.getByText("No sales to undo.")).toBeVisible();
    expect(await stockOf(blackL.id)).toBe(3);
    await expectNoSidewaysScroll(page);
  } finally {
    await deleteTestProducts([shirt.id]);
    await deleteTestStaff([staff.id]);
  }
});

test("FR-INV-004 clash message, choose Already sold in shop, sale saves", async ({ page, context }) => {
  await page.setViewportSize({ width: 375, height: 780 });
  const staff = await createTestStaff({ name: "E2E Shop Clash" });
  const shirt = await createTestProduct({ sizes: ["M", "L"], colours: ["Black"] });
  const blackM = shirt.variants.find((v) => v.size === "M")!;
  const blackL = shirt.variants.find((v) => v.size === "L")!;
  // Black / M is at 0 because Paid order IB-… (not packed) has the last piece.
  const paid = await createTestOrder({
    status: "PAID",
    paidAt: new Date(),
    lines: [{ variantId: blackM.id, quantity: 1 }],
  });
  try {
    const { number } = await testDb().order.findUniqueOrThrow({ where: { id: paid.id } });
    await give(blackL.id, 2);
    await signIn(context, staff.id);
    await page.goto("/admin/stock/shop-sale");
    await page.getByLabel("Product name or SKU").fill(shirt.name.split(" ").at(-1)!);
    await page
      .getByRole("list", { name: "Matching products" })
      .getByRole("button", { name: shirt.name })
      .click();
    const grid = page.getByTestId("stock-grid");
    const tapM = () => grid.getByRole("button", { name: /^Add one: Black \/ M,/ }).click();
    await grid.getByRole("button", { name: /^Add one: Black \/ L,/ }).click();

    // Black / M at 0: the clash message names the order, with the two buttons.
    await tapM();
    const prompt = page.getByTestId("clash-prompt");
    await expect(prompt).toContainText(
      `${shirt.name} Black / M was sold online (order IB-${number}, not packed yet). Keep this piece for that order?`,
    );
    await expectTapSize(page, "Keep for online order");
    await expectTapSize(page, "Already sold in shop");
    await expectNoSidewaysScroll(page);
    await expect(page.getByRole("button", { name: "Save sale" })).toBeDisabled();

    // Keep for online order: the line is not on the sale; Black / L stays.
    await page.getByRole("button", { name: "Keep for online order" }).click();
    await expect(prompt).toHaveCount(0);
    await expect(page.getByTestId("sale-line")).toHaveCount(1);
    await expect(page.getByTestId("sale-line")).toContainText(`${shirt.name} Black / L`);

    // Again, and Already sold in shop: the line is added and the sale saves.
    await tapM();
    await page.getByRole("button", { name: "Already sold in shop" }).click();
    await expect(page.getByTestId("sale-line")).toHaveCount(2);
    await expect(page.getByLabel(`Quantity: ${shirt.name} Black / M`)).toHaveValue("1");
    await page.getByRole("button", { name: "Save sale" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Sale saved" })).toHaveText(
      "Sale saved: 2 pieces.",
    );
    expect(await stockOf(blackM.id)).toBe(0);
    expect(await stockOf(blackL.id)).toBe(1);
    const flags = await testDb().missingItemFlag.findMany({ where: { orderId: paid.id } });
    expect(flags.map((f) => [f.variantId, f.quantity, f.source, f.resolvedAt])).toEqual([
      [blackM.id, 1, "SHOP_SALE_CLASH", null],
    ]);
    await expectNoSidewaysScroll(page);
  } finally {
    await deleteTestOrders([paid.id]);
    await deleteTestProducts([shirt.id]);
    await deleteTestStaff([staff.id]);
  }
});
