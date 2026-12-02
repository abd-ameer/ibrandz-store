import { expect, test } from "@playwright/test";

test("DES-001 DES-101 primary button is Luxury Black with white text", async ({ page }) => {
  await page.goto("/");
  const button = page.getByTestId("primary-button");
  await expect(button).toBeVisible();
  await expect(button).toHaveCSS("background-color", "rgb(20, 20, 20)");
  await expect(button).toHaveCSS("color", "rgb(255, 255, 255)");
  await expect(button).toHaveCSS("border-radius", "0px");
});

test("DES-002 page uses the Geist font", async ({ page }) => {
  await page.goto("/");
  const family = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
  expect(family.toLowerCase()).toContain("geist");
});

test("DES-005 tap target is at least 44px and there is no sideways scroll", async ({ page }) => {
  await page.goto("/");
  const box = await page.getByTestId("primary-button").boundingBox();
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});
