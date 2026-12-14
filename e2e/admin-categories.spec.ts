import { randomBytes } from "node:crypto";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { ensureSizeLists } from "../src/core/catalog/size-lists";
import { deleteTestCategories, freeTestCode } from "../src/core/test/category";
import { createTestSession, createTestStaff, deleteTestStaff, testDb } from "../src/core/test/staff";

// FR-CAT-002: /admin/categories, on a 360 px phone and a laptop (FR-ADM-011).

test.beforeAll(async () => {
  await ensureSizeLists(testDb());
});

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

test("FR-CAT-002 a Store Manager creates and renames a category", async ({ page, context }) => {
  const staff = await createTestStaff({ name: "E2E Manager" });
  const tag = randomBytes(3).toString("hex");
  const name = `T-shirts ${tag}`;
  const renamed = `Tees ${tag}`;
  try {
    await signIn(context, staff.id);
    await page.goto("/admin");
    const nav = page.getByRole("navigation", { name: "Catalog" });
    await expect(nav.getByRole("link")).toHaveText(["Products", "Categories", "Fits", "Size charts"]);
    await nav.getByRole("link", { name: "Categories" }).click();
    await expect(page).toHaveURL(/\/admin\/categories$/);

    // FR-CAT-012 (DEC-173): pre-filled from the name; staff can change it before saving.
    await page.getByLabel("Name", { exact: true }).fill(name);
    await expect(page.getByLabel("Code (3 letters)")).toHaveValue("TSH");
    const code = await freeTestCode();
    await page.getByLabel("Code (3 letters)").fill(code.toLowerCase());
    await expect(page.getByLabel("Code (3 letters)")).toHaveValue(code);

    // FR-CAT-019: a size list must be picked; the other fields keep their values.
    await page.getByRole("button", { name: "Add category" }).click();
    await expect(page.locator("#category-size-list-error")).toHaveText("Choose a size list.");
    await expect(page.getByLabel("Name", { exact: true })).toHaveValue(name);
    await expect(page.getByLabel("Code (3 letters)")).toHaveValue(code);
    await page.getByLabel("Size list").selectOption("Tops");
    await page.getByRole("button", { name: "Add category" }).click();

    await expect(page.getByTestId("category-added")).toHaveText(`Added ${name}.`);
    await expect(page.getByLabel("Name", { exact: true })).toHaveValue("");
    const row = page.getByTestId("category-row").filter({ hasText: `Code ${code}` });
    await expect(row).toContainText(name);
    await expect(row).toContainText("Tops sizes · 0 products");

    await row.getByRole("button", { name: `Rename: ${name}` }).click();
    await row.getByLabel("New name").fill(renamed);
    await row.getByRole("button", { name: "Save" }).click();
    await expect(row).toContainText(renamed);
    await expect(row.getByRole("status")).toHaveText("Renamed.");

    await expect(page.getByLabel("Name", { exact: true })).toHaveCSS("font-size", "16px");
    await expect(page.getByLabel("Size list")).toHaveCSS("font-size", "16px");
    const box = await nav.getByRole("link", { name: "Fits" }).boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    expect(box!.width).toBeGreaterThanOrEqual(44);
    await expectNoSidewaysScroll(page);

    // Delete asks first, even with no products. Cancel and Escape keep the category.
    const trigger = row.getByRole("button", { name: `Delete: ${renamed}` });
    const dialog = page.getByRole("dialog", { name: "Delete category" });
    await trigger.click();
    await expect(dialog).toContainText(`Delete "${renamed}"? This cannot be undone.`);
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
    await expectNoSidewaysScroll(page);
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
    await trigger.click();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(row).toHaveCount(1);

    await trigger.click();
    await dialog.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(row).toHaveCount(0);
  } finally {
    const left = await testDb().category.findMany({
      where: { name: { in: [name, renamed] } },
      select: { id: true },
    });
    await deleteTestCategories(left.map((c) => c.id));
    await deleteTestStaff([staff.id]);
  }
});

test("FR-CAT-002 the categories page asks a visitor to log in", async ({ page }) => {
  await page.goto("/admin/categories");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(page.getByRole("navigation", { name: "Catalog" })).toHaveCount(0);
});
