import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { applyStockMovement } from "../src/core/stock/apply-stock-movement";
import { createTestProduct, deleteTestProducts } from "../src/core/test/product";
import { createTestSession, createTestStaff, deleteTestStaff, testDb } from "../src/core/test/staff";

// Receive stock (FR-INV-007) on a 360 px phone: two products in one Save, one receipt ID, shown in stock history.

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

async function expectTapSize(page: Page, name: string | RegExp) {
  const box = await page.getByRole("button", { name }).first().boundingBox();
  expect(box!.width).toBeGreaterThanOrEqual(44);
  expect(box!.height).toBeGreaterThanOrEqual(44);
}

const stockOf = async (variantId: string) =>
  (await testDb().variant.findUniqueOrThrow({ where: { id: variantId } })).stock;

test("FR-INV-007 at 360 px receive two products in one Save", async ({ page, context }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  const staff = await createTestStaff({ name: "E2E Receive Stock" });
  const shirt = await createTestProduct({ sizes: ["S", "M", "L", "XL", "XXL"], colours: ["Black", "White"] });
  const chino = await createTestProduct({ sizes: ["30", "32", "34"], colours: ["Navy"] });
  const whiteM = shirt.variants.find((v) => v.colour === "White" && v.size === "M")!;
  const navy32 = chino.variants.find((v) => v.size === "32")!;
  try {
    await testDb().$transaction((tx) =>
      applyStockMovement(tx, { variantId: navy32.id, change: 1, reason: "INITIAL_IMPORT", staffId: null }),
    );
    await signIn(context, staff.id);

    // From the Stock group of the admin nav.
    await page.goto("/admin");
    await page.getByRole("navigation", { name: "Stock" }).getByRole("link", { name: "Receive stock" }).click();
    await expect(page).toHaveURL(/\/admin\/stock\/receive$/);
    await expect(page.getByRole("heading", { name: "Receive stock" })).toBeVisible();

    // White / M at 0: tap it 5 times. No stock cap when adding.
    const search = page.getByLabel("Product name or SKU");
    await search.fill(shirt.name.split(" ").at(-1)!);
    await page
      .getByRole("list", { name: "Matching products" })
      .getByRole("button", { name: shirt.name })
      .click();
    const grid = page.getByTestId("stock-grid");
    const whiteMBox = grid.getByRole("button", { name: /^Add one: White \/ M,/ });
    await expect(whiteMBox).toHaveAccessibleName("Add one: White / M, 0 in stock");
    await expectTapSize(page, /^Add one: White \/ M,/);
    for (let i = 0; i < 5; i++) await whiteMBox.click();
    await expect(page.getByTestId("stock-grid-notice")).toHaveCount(0);
    await expect(page.getByLabel(`Quantity: ${shirt.name} White / M`)).toHaveValue("5");
    await expectNoSidewaysScroll(page);

    // A second product on the same delivery, typed quantity.
    await search.fill(chino.variants[0].sku.split("-").slice(0, 2).join("-"));
    await page
      .getByRole("list", { name: "Matching products" })
      .getByRole("button", { name: chino.name })
      .click();
    await expect(grid.getByRole("heading", { name: chino.name })).toBeVisible();
    await grid.getByRole("button", { name: /^Add one: Navy \/ 32,/ }).click();
    await page.getByLabel(`Quantity: ${chino.name} Navy / 32`).fill("12");
    await expect(page.getByRole("heading", { name: "This delivery (17 pieces)" })).toBeVisible();
    await expectTapSize(page, `Add one: ${chino.name} Navy / 32`);
    await expectTapSize(page, "Save delivery");
    await expectNoSidewaysScroll(page);

    // One Save: one receipt, two NEW_STOCK movements sharing its ID; the grid shows the new stock.
    await page.getByRole("button", { name: "Save delivery" }).click();
    const saved = page.getByRole("status").filter({ hasText: "Delivery saved" });
    await expect(saved).toContainText("Delivery saved: 17 pieces added. Receipt ");
    await expect(page.getByTestId("sale-line")).toHaveCount(0);
    await expect(grid.getByRole("button", { name: /^Add one: Navy \/ 32,/ })).toHaveAccessibleName(
      "Add one: Navy / 32, 13 in stock",
    );
    expect(await stockOf(whiteM.id)).toBe(5);
    expect(await stockOf(navy32.id)).toBe(13);
    const moves = await testDb().stockMovement.findMany({
      where: { variantId: { in: [whiteM.id, navy32.id] }, reason: "NEW_STOCK" },
      orderBy: { change: "asc" },
    });
    expect(moves.map((m) => [m.variantId, m.change])).toEqual([
      [whiteM.id, 5],
      [navy32.id, 12],
    ]);
    const receiptId = moves[0].receiptId!;
    expect(receiptId).toBeTruthy();
    expect(moves[1].receiptId).toBe(receiptId);
    await expect(saved).toHaveText(`Delivery saved: 17 pieces added. Receipt ${receiptId}.`);
    await expectNoSidewaysScroll(page);

    // FR-INV-002: the product's stock history shows the receipt ID as the link.
    await page.goto(`/admin/products/${shirt.id}/stock/history`);
    await expect(page.getByText(`Receipt ${receiptId}`)).toBeVisible();
    await expectNoSidewaysScroll(page);
  } finally {
    await deleteTestProducts([shirt.id, chino.id]);
    await deleteTestStaff([staff.id]);
  }
});
