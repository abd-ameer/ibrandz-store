import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { createTestPhoto } from "../src/core/test/photo";
import { createTestProduct, deleteTestProducts } from "../src/core/test/product";
import {
  createTestSession,
  createTestStaff,
  deleteTestStaff,
  testDb,
  testOwner,
} from "../src/core/test/staff";

// Draft and Published (FR-CAT-011) and price change history (FR-ADM-010), on a 360 px phone and a laptop.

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

test("FR-CAT-011 FR-CAT-008 publish refused, add a photo row, publish succeeds", async ({
  page,
  context,
}) => {
  const staff = await createTestStaff({ name: "E2E Manager" });
  const product = await createTestProduct({ colours: ["Black", "White"] });
  try {
    await createTestPhoto({ productId: product.id, colour: "Black" });
    await signIn(context, staff.id);
    await page.goto(`/admin/products/${product.id}`);
    const status = page.getByRole("region", { name: "Status" });
    await expect(status.getByTestId("product-status")).toHaveText(/Draft/);

    await status.getByRole("button", { name: "Publish" }).click();
    await expect(status.getByRole("alert")).toHaveText("Add a photo of White before publishing.");
    await expect(status.getByTestId("product-status")).toHaveText(/Draft/);
    await expectNoSidewaysScroll(page);

    await createTestPhoto({ productId: product.id, colour: "White" });
    await page.reload();
    await status.getByRole("button", { name: "Publish" }).click();
    await expect(status.getByTestId("product-status")).toHaveText(/Published/);
    await expect(status.getByRole("button", { name: "Hide" })).toBeVisible();

    await page.goto("/admin/products?status=published");
    await expect(page.getByRole("link", { name: product.name })).toBeVisible();
    await page.goto("/admin/products?status=draft");
    await expect(page.getByRole("link", { name: product.name })).toHaveCount(0);
  } finally {
    await deleteTestProducts([product.id]);
    await deleteTestStaff([staff.id]);
  }
});

test("FR-CAT-011 DEC-179 Hide then Cancel keeps it Published, Hide confirmed moves it to Draft, no Delete", async ({
  page,
  context,
}) => {
  const staff = await createTestStaff({ name: "E2E Manager" });
  const product = await createTestProduct({ colours: ["Black"] });
  try {
    await createTestPhoto({ productId: product.id });
    await testDb().product.update({
      where: { id: product.id },
      data: { status: "PUBLISHED", publishedAt: new Date() },
    });
    await signIn(context, staff.id);
    await page.goto(`/admin/products/${product.id}`);
    const status = page.getByRole("region", { name: "Status" });
    await expect(status.getByTestId("product-status")).toHaveText(/Published/);
    await expect(page.getByRole("button", { name: /delete/i })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /delete/i })).toHaveCount(0);

    const dialog = page.getByRole("dialog", { name: "Hide product" });
    await status.getByRole("button", { name: "Hide" }).click();
    await expect(dialog).toContainText("This takes it off the website. Continue?");
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
    await page.reload();
    await expect(status.getByTestId("product-status")).toHaveText(/Published/);
    expect((await testDb().product.findUniqueOrThrow({ where: { id: product.id } })).status).toBe(
      "PUBLISHED",
    );

    await status.getByRole("button", { name: "Hide" }).click();
    await dialog.getByRole("button", { name: "Hide" }).click();
    await expect(status.getByTestId("product-status")).toHaveText(/Draft/);
    expect((await testDb().product.findUniqueOrThrow({ where: { id: product.id } })).status).toBe("DRAFT");
  } finally {
    await deleteTestProducts([product.id]);
    await deleteTestStaff([staff.id]);
  }
});

test("FR-ADM-010 the Owner sees price changes; a Store Manager is refused and logged", async ({
  page,
  context,
  browser,
}) => {
  const owner = await testOwner();
  test.skip(!owner, "The Owner account is not Active");
  const manager = await createTestStaff({ name: "E2E Manager" });
  const product = await createTestProduct({ price: 2490 });
  try {
    await testDb().priceChange.create({
      data: { productId: product.id, oldPrice: 1990, newPrice: 2490, staffId: manager.id },
    });

    await signIn(context, owner!.id);
    await page.goto(`/admin/products/${product.id}`);
    await page.getByRole("link", { name: "Price changes for this product" }).click();
    await expect(page).toHaveURL(/\/admin\/price-changes\?product=/);
    const rows = page.getByTestId("price-change");
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText(product.name);
    await expect(rows.first()).toContainText("LKR 1,990 → LKR 2,490");
    await expect(rows.first()).toContainText("E2E Manager");
    await expectNoSidewaysScroll(page);

    const other = await browser.newContext();
    try {
      await signIn(other, manager.id);
      const managerPage = await other.newPage();
      await managerPage.goto(`/admin/products/${product.id}`);
      await expect(managerPage.getByRole("link", { name: "Price changes for this product" })).toHaveCount(0);
      await managerPage.goto(`/admin/price-changes?product=${product.id}`);
      await expect(managerPage.getByTestId("access-refused")).toBeVisible();
      await expect(managerPage.getByTestId("price-change")).toHaveCount(0);
      await expect(managerPage.getByText("LKR 1,990")).toHaveCount(0);
      const denied = await testDb().auditLog.count({
        where: { staffId: manager.id, action: "prices.history", outcome: "DENIED" },
      });
      expect(denied).toBeGreaterThan(0);
    } finally {
      await other.close();
    }
  } finally {
    await deleteTestProducts([product.id]);
    await deleteTestStaff(owner?.created ? [manager.id, owner.id] : [manager.id]);
  }
});
