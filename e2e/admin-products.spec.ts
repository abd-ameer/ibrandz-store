import { randomBytes } from "node:crypto";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { ensureColourType } from "../src/core/catalog/option-types";
import { createTestCategory, deleteTestCategories } from "../src/core/test/category";
import { createTestFit, deleteTestFits } from "../src/core/test/fit";
import { deleteTestProducts } from "../src/core/test/product";
import { createTestSession, createTestStaff, deleteTestStaff, testDb } from "../src/core/test/staff";

// Products: /admin/products, on a 360 px phone and a laptop (FR-ADM-011).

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

test("FR-CAT-006 create a product with two colours and two sizes, switch one off, see the SKUs", async ({
  page,
  context,
}) => {
  const staff = await createTestStaff({ name: "E2E Manager" });
  await ensureColourType(testDb());
  const category = await createTestCategory();
  const fit = await createTestFit();
  const name = `Linen shirt ${randomBytes(3).toString("hex")}`;
  try {
    await signIn(context, staff.id);
    await page.goto("/admin/products");
    await page.getByRole("link", { name: "Add product" }).click();

    // FR-CAT-004: an empty form is refused with a message per field.
    await page.getByRole("button", { name: "Create product" }).click();
    for (const message of ["Enter a name.", "Choose a category.", "Enter a price.", "Choose a fit."])
      await expect(page.getByText(message, { exact: true })).toBeVisible();

    await page.getByLabel("Name", { exact: true }).fill(name);
    await page.getByLabel("Category").selectOption(category.id);
    await page.getByLabel("Price (LKR, whole rupees)").fill("2490");
    await page.getByLabel("Fit").selectOption(fit.id);
    await page.getByLabel("M", { exact: true }).check();
    await page.getByLabel("L", { exact: true }).check();
    await page.getByLabel("Colour 1 name").fill("Black");
    await page.getByRole("button", { name: "Add colour" }).click();
    await page.getByLabel("Colour 2 name").fill("Light Blue");
    await expect(page.getByLabel("Colour 2 name")).toHaveCSS("font-size", "16px");
    await expectNoSidewaysScroll(page);
    await page.getByRole("button", { name: "Create product" }).click();

    await expect(page).toHaveURL(/\/admin\/products\/(?!new$)[a-z0-9]+$/);
    const rows = page.getByTestId("variant-row");
    await expect(rows).toHaveCount(4);
    const sku = (colour: string, size: string) =>
      new RegExp(`${category.code}-\\d{4,}-${colour}-${size} · On`);
    await expect(rows.filter({ hasText: "Black / M" })).toContainText(sku("BLA", "M"));
    await expect(rows.filter({ hasText: "Light Blue / L" })).toContainText(sku("LIG", "L"));
    await expect(page.getByText("SKUs are fixed after the first publish.")).toBeVisible();

    const target = rows.filter({ hasText: "Light Blue / M" });
    const off = target.getByRole("button", { name: "Switch off: Light Blue / M" });
    const box = await off.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    await off.click();
    await expect(target).toContainText("· Off");
    await expect(target.getByRole("button", { name: "Switch on: Light Blue / M" })).toBeVisible();
    await expectNoSidewaysScroll(page);
    await expect(page.getByRole("button", { name: /delete/i })).toHaveCount(0); // CR-016

    // FR-ADM-010: a price change is saved, and the switched-off combination stays off.
    await page.getByRole("textbox", { name: "Price (LKR, whole rupees)", exact: true }).fill("2990");
    await page.getByRole("button", { name: "Save product" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.");
    await expect(target).toContainText("· Off");

    // FR-CAT-012 (DEC-180): a colour renamed before the first publish gets new SKUs.
    await page.getByRole("textbox", { name: "Colour 1 name" }).fill("Navy");
    await page.getByRole("button", { name: "Save product" }).click();
    await expect(rows.filter({ hasText: "Navy / M" })).toContainText(sku("NAV", "M"));

    await page.getByRole("link", { name: "All products" }).click();
    await expect(page.getByTestId("product-row").filter({ hasText: name })).toContainText(
      "LKR 2,990 · Draft",
    );
    await expectNoSidewaysScroll(page);
    await page.getByTestId("product-row").filter({ hasText: name }).getByRole("link").click();
    await expect(page.getByRole("textbox", { name: "Name", exact: true })).toHaveValue(name);
    await page.getByRole("link", { name: "All products" }).click();

    // The next new product starts empty, not with the last one's values.
    await page.getByRole("link", { name: "Add product" }).click();
    await expect(page).toHaveURL(/\/admin\/products\/new$/);
    await expect(page.getByRole("textbox", { name: "Name", exact: true })).toHaveValue("");
    await expect(page.getByRole("textbox", { name: "Colour 1 name" })).toHaveValue("");
    await expect(page.getByRole("textbox", { name: "Colour 2 name" })).toHaveCount(0);
  } finally {
    const made = await testDb().product.findMany({
      where: { categoryId: category.id },
      select: { id: true },
    });
    await deleteTestProducts(made.map((p) => p.id));
    await deleteTestCategories([category.id]);
    await deleteTestFits([fit.id]);
    await deleteTestStaff([staff.id]);
  }
});

test("FR-CAT-004 the products pages ask a visitor to log in", async ({ page }) => {
  for (const path of ["/admin/products", "/admin/products/new", "/admin/products/nope"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/admin\/login$/);
  }
});
