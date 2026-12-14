import { randomBytes } from "node:crypto";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { deleteTestFits } from "../src/core/test/fit";
import { createTestSession, createTestStaff, deleteTestStaff, testDb } from "../src/core/test/staff";

// FR-CAT-010: /admin/fits, on a 360 px phone and a laptop (FR-ADM-011).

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

test("FR-CAT-010 a Store Manager adds a fit, sees the duplicate message, renames and deletes it", async ({
  page,
  context,
}) => {
  const staff = await createTestStaff({ name: "E2E Manager" });
  const tag = randomBytes(3).toString("hex");
  const name = `Oversized ${tag}`;
  const renamed = `Boxy ${tag}`;
  try {
    await signIn(context, staff.id);
    await page.goto("/admin/fits");

    const field = page.getByLabel("Name", { exact: true });
    await field.fill(name);
    await page.getByRole("button", { name: "Add fit" }).click();
    await expect(page.getByTestId("fit-added")).toHaveText(`Added ${name}.`);
    await expect(field).toHaveValue("");
    const row = page.getByTestId("fit-row").filter({ hasText: tag });
    await expect(row).toContainText(name);
    await expect(row).toContainText("0 products");

    await field.fill(name.toLowerCase());
    await page.getByRole("button", { name: "Add fit" }).click();
    await expect(page.locator("#fit-name-error")).toHaveText("This fit already exists");
    await expect(field).toHaveValue(name.toLowerCase());
    await expect(row).toHaveCount(1);

    await expect(field).toHaveCSS("font-size", "16px");
    for (const button of [`Rename: ${name}`, `Delete: ${name}`]) {
      const box = await row.getByRole("button", { name: button }).boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(box!.width).toBeGreaterThanOrEqual(44);
    }
    await expectNoSidewaysScroll(page);

    await row.getByRole("button", { name: `Rename: ${name}` }).click();
    await row.getByLabel("New name").fill(renamed);
    await row.getByRole("button", { name: "Save" }).click();
    await expect(row).toContainText(renamed);
    await expect(row.getByRole("status")).toHaveText("Renamed.");

    await row.getByRole("button", { name: `Delete: ${renamed}` }).click();
    const dialog = page.getByRole("dialog", { name: "Delete fit" });
    await expect(dialog).toContainText(`Delete "${renamed}"? This cannot be undone.`);
    await dialog.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(row).toHaveCount(0);
  } finally {
    const left = await testDb().fit.findMany({
      where: { name: { in: [name, renamed] } },
      select: { id: true },
    });
    await deleteTestFits(left.map((f) => f.id));
    await deleteTestStaff([staff.id]);
  }
});

test("FR-CAT-010 the fits page asks a visitor to log in", async ({ page }) => {
  await page.goto("/admin/fits");
  await expect(page).toHaveURL(/\/admin\/login$/);
});
