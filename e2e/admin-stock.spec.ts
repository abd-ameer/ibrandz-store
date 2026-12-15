import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { applyStockMovement } from "../src/core/stock/apply-stock-movement";
import { createTestProduct, deleteTestProducts } from "../src/core/test/product";
import { createTestSession, createTestStaff, deleteTestStaff, testDb } from "../src/core/test/staff";

// A product's stock page: Adjust stock with a reason (FR-INV-006) and waiting counts (FR-MKT-005),
// on a 360 px phone and a laptop (FR-ADM-011).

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

const WAITING_EMAIL = "waiting-e2e@example.com";

test("FR-INV-006 FR-MKT-005 adjust a variant with a reason, waiting count without emails", async ({
  page,
  context,
}) => {
  const staff = await createTestStaff({ name: "E2E Stock Manager" });
  const product = await createTestProduct({ sizes: ["M", "L"], colours: ["White"] });
  const whiteL = product.variants.find((v) => v.size === "L")!;
  try {
    const db = testDb();
    await db.$transaction((tx) =>
      applyStockMovement(tx, { variantId: whiteL.id, change: 5, reason: "INITIAL_IMPORT", staffId: null }),
    );
    await db.alert.createMany({
      data: [0, 1, 2, 3, 4].map((i) => ({
        email: `${i}-${WAITING_EMAIL}`,
        emailLower: `${i}-${WAITING_EMAIL}`,
        variantId: whiteL.id,
        status: i < 4 ? ("ACTIVE" as const) : ("SENT" as const),
      })),
    });
    await signIn(context, staff.id);

    // From the product page's Stock link.
    await page.goto(`/admin/products/${product.id}`);
    await page.getByRole("link", { name: "Stock", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/admin/products/${product.id}/stock$`));

    const row = page.getByTestId("stock-row").filter({ hasText: "White / L" });
    await expect(row.getByTestId("stock-count")).toHaveText("5 in stock");
    await expect(row.getByTestId("waiting-count")).toHaveText("4 waiting");
    await expect(page.locator("body")).not.toContainText("@");
    await expectNoSidewaysScroll(page);

    // 5 to 3 with the - button, no reason: not saved.
    const minus = row.getByRole("button", { name: "Take one off: White / L" });
    const box = await minus.boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.height).toBeGreaterThanOrEqual(44);
    await minus.click();
    await minus.click();
    await expect(row.getByLabel("New stock")).toHaveValue("3");
    await row.getByRole("button", { name: "Save" }).click();
    await expect(row.locator("p", { hasText: /^Choose a reason$/ })).toBeVisible();
    await expect(row.getByLabel("Reason")).toHaveAttribute("aria-invalid", "true");
    await expect(row.getByTestId("stock-count")).toHaveText("5 in stock");

    // With "Damaged or lost": saved as -2 with the staff member's name.
    await row.getByLabel("Reason").selectOption({ label: "Damaged or lost" });
    await row.getByRole("button", { name: "Save" }).click();
    await expect(row.getByRole("status")).toHaveText("Saved: 5 → 3");
    await expect(row.getByTestId("stock-count")).toHaveText("3 in stock");
    await expect(row.getByLabel("New stock")).toHaveValue("3");
    await expectNoSidewaysScroll(page);

    const moves = await db.stockMovement.findMany({
      where: { variantId: whiteL.id, reason: "DAMAGED_OR_LOST" },
    });
    expect(moves).toHaveLength(1);
    expect(moves[0]).toMatchObject({ change: -2, stockBefore: 5, stockAfter: 3, staffId: staff.id });

    // Typing a number below 0 is refused.
    await row.getByLabel("New stock").fill("-1");
    await row.getByLabel("Reason").selectOption({ label: "Stock count correction" });
    await row.getByRole("button", { name: "Save" }).click();
    await expect(row.getByText("Stock cannot go below 0.")).toBeVisible();
    await expect(row.getByTestId("stock-count")).toHaveText("3 in stock");
  } finally {
    await deleteTestProducts([product.id]);
    await deleteTestStaff([staff.id]);
  }
});
