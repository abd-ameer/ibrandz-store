import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { applyStockMovement, type StockMovementInput } from "../src/core/stock/apply-stock-movement";
import { createTestProduct, deleteTestProducts } from "../src/core/test/product";
import { createTestSession, createTestStaff, deleteTestStaff, testDb } from "../src/core/test/staff";

// A product's stock history (FR-INV-002): its own read-only page, reached from the stock page, filtered by
// reason, on a 360 px phone and a laptop (FR-ADM-011).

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

test("FR-INV-002 from the stock page open Stock history and filter by reason", async ({ page, context }) => {
  const staff = await createTestStaff({ name: "E2E History Manager" });
  const product = await createTestProduct({ sizes: ["M", "L"], colours: ["White"] });
  const [whiteM, whiteL] = product.variants;
  try {
    const db = testDb();
    const moves: StockMovementInput[] = [
      { variantId: whiteM.id, change: 4, reason: "INITIAL_IMPORT", staffId: null },
      { variantId: whiteL.id, change: 5, reason: "INITIAL_IMPORT", staffId: null },
      { variantId: whiteL.id, change: -2, reason: "DAMAGED_OR_LOST", staffId: staff.id },
      { variantId: whiteM.id, change: 3, reason: "NEW_STOCK", staffId: staff.id },
    ];
    for (const [i, move] of moves.entries()) {
      const { movementId } = await db.$transaction((tx) => applyStockMovement(tx, move));
      await db.stockMovement.update({
        where: { id: movementId },
        data: { createdAt: new Date(Date.UTC(2026, 11, 11, 8, 30 + i)) },
      });
    }
    await signIn(context, staff.id);

    // From the stock page's Stock history link; the stock page itself shows no history.
    await page.goto(`/admin/products/${product.id}/stock`);
    await expect(page.getByTestId("stock-movement")).toHaveCount(0);
    const link = page.getByRole("link", { name: "Stock history" });
    const box = await link.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    await link.click();
    await expect(page).toHaveURL(new RegExp(`/admin/products/${product.id}/stock/history$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Stock history: ${product.name}`);

    // Newest first, with change, before and after, reason, who and when (Colombo time).
    const rows = page.getByTestId("stock-movement");
    await expect(rows).toHaveCount(4);
    await expect(rows.getByTestId("movement-reason")).toHaveText([
      "New stock arrived",
      "Damaged or lost",
      "Initial import",
      "Initial import",
    ]);
    await expect(rows.nth(1)).toContainText("White / L");
    await expect(rows.nth(1)).toContainText(whiteL.sku);
    await expect(rows.nth(1).getByTestId("movement-change")).toContainText("-2");
    await expect(rows.nth(1).getByTestId("movement-stock")).toContainText("5 → 3");
    await expect(rows.nth(1).getByTestId("movement-who")).toContainText("E2E History Manager");
    await expect(rows.nth(1)).toContainText("11 Dec 2026, 14:02");
    await expect(rows.nth(3).getByTestId("movement-who")).toContainText("System");
    await expectNoSidewaysScroll(page);

    // Filter by reason.
    await page.getByRole("combobox", { name: "Reason" }).selectOption({ label: "Damaged or lost" });
    await page.getByRole("button", { name: "Show" }).click();
    await expect(page).toHaveURL(/reason=DAMAGED_OR_LOST/);
    await expect(rows).toHaveCount(1);
    await expect(rows.getByTestId("movement-stock")).toContainText("5 → 3");
    await expect(page.getByRole("combobox", { name: "Reason" })).toHaveValue("DAMAGED_OR_LOST");
    await expectNoSidewaysScroll(page);

    // And by size and colour: White / M has no Damaged or lost movement.
    await page
      .getByRole("combobox", { name: "Size and colour" })
      .selectOption({ label: `White / M (${whiteM.sku})` });
    await page.getByRole("button", { name: "Show" }).click();
    await expect(rows).toHaveCount(0);
    await expect(page.getByText("No stock movements match these filters.")).toBeVisible();
  } finally {
    await deleteTestProducts([product.id]);
    await deleteTestStaff([staff.id]);
  }
});
