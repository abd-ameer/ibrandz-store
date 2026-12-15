import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { applyStockMovement } from "../src/core/stock/apply-stock-movement";
import { createTestProduct, deleteTestProducts } from "../src/core/test/product";
import { createTestSession, createTestStaff, deleteTestStaff, testDb } from "../src/core/test/staff";

// Settings → Stock: the low-stock threshold (FR-ADM-007), and the Low stock and Sold out marks on a
// product's stock page (FR-INV-012), on a 360 px phone (FR-ADM-011).

async function signIn(context: BrowserContext, staffId: string) {
  await context.addCookies([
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

test("FR-ADM-007 FR-INV-012 a Store Manager changes the threshold to 5; the stock page marks low stock and sold out", async ({
  page,
  context,
}, testInfo) => {
  // The threshold is one row for the whole store: two projects changing it at once would race.
  test.skip(testInfo.project.name !== "phone-360", "runs once, at 360 px");
  const db = testDb();
  const saved = (await db.storeSettings.findUnique({ where: { id: 1 } }))?.lowStockThreshold ?? 3;
  const staff = await createTestStaff({ name: "E2E Threshold Manager" });
  const product = await createTestProduct({ sizes: ["M", "L", "XL"], colours: ["Black"] });
  const [blackM, blackL] = product.variants;
  try {
    for (const [variantId, change] of [
      [blackM.id, 5],
      [blackL.id, 6],
    ] as const)
      await db.$transaction((tx) =>
        applyStockMovement(tx, { variantId, change, reason: "INITIAL_IMPORT", staffId: null }),
      );
    await signIn(context, staff.id);

    await page.goto("/admin/settings/stock");
    await expect(page.getByRole("heading", { name: "Settings · Stock" })).toBeVisible();
    const field = page.getByLabel("Low-stock threshold (units)");
    await expect(field).toHaveValue(String(saved));
    await expectNoSidewaysScroll(page);

    // Not a whole number: refused, nothing saved.
    await field.fill("-2");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Enter a whole number, 0 or more.")).toBeVisible();

    await page.getByLabel("Low-stock threshold (units)").fill("5");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByTestId("threshold-saved")).toContainText("1 to 5");
    await expect(page.getByLabel("Low-stock threshold (units)")).toHaveValue("5");
    const row = await db.auditLog.findFirst({
      where: { staffId: staff.id, action: "settings.lowStockThreshold" },
    });
    expect(row?.after).toEqual({ lowStockThreshold: 5 });

    await page.goto(`/admin/products/${product.id}/stock`);
    const mark = (label: string) =>
      page.getByTestId("stock-row").filter({ hasText: label }).getByTestId("stock-mark");
    await expect(mark("Black / M")).toHaveText("Low stock");
    await expect(mark("Black / L")).toHaveCount(0);
    await expect(mark("Black / XL")).toHaveText("Sold out");
    await expectNoSidewaysScroll(page);
  } finally {
    await db.storeSettings.update({ where: { id: 1 }, data: { lowStockThreshold: saved } });
    await deleteTestProducts([product.id]);
    await deleteTestStaff([staff.id]);
  }
});
