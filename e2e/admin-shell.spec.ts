import { expect, test } from "@playwright/test";

test("FR-ADM-001 admin at /admin is hidden from search engines and never cached", async ({ page }) => {
  const response = await page.goto("/admin");
  expect(response?.status()).toBe(200);
  expect(response?.headers()["x-robots-tag"]).toContain("noindex");
  expect(response?.headers()["cache-control"] ?? "").toContain("no-store");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});

test("DES-101 admin shares the design tokens (Luxury Black button)", async ({ page }) => {
  await page.goto("/admin/login");
  await expect(page.getByTestId("primary-button")).toHaveCSS("background-color", "rgb(20, 20, 20)");
});

test("FR-ADM-001 customer pages are not marked noindex by the admin headers", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.headers()["x-robots-tag"]).toBeUndefined();
});
