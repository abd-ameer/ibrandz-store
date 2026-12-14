import { expect, test } from "@playwright/test";
import { createTestStaff, deleteTestStaff, type TestStaff } from "../src/core/test/staff";

// FR-ADM-001: staff log in at /admin/login, see the admin home, and log out.
let staff: TestStaff;
test.beforeEach(async () => {
  staff = await createTestStaff({ name: "E2E Manager" });
});
test.afterEach(async () => {
  await deleteTestStaff([staff.id]);
});

test("FR-ADM-001 log in, see the admin home, log out, land on the login page", async ({ page, context }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);

  await page.getByLabel("Email").fill(staff.email);
  await page.getByLabel("Password").fill(staff.password);
  await page.getByRole("button", { name: "Log in" }).click();

  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByTestId("staff-identity")).toHaveText("Logged in as E2E Manager (Store Manager)");
  const cookie = (await context.cookies()).find((c) => c.name === "__Host-ibz_admin");
  expect(cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: "Strict", path: "/" });

  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  expect((await context.cookies()).find((c) => c.name === "__Host-ibz_admin")).toBeUndefined();

  // The old session is gone: /admin sends the visitor back to the login page.
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test("FR-ADM-001 a wrong password shows one generic message; the form fits a 360 px phone", async ({
  page,
}) => {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(staff.email);
  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.locator("form [role=alert]")).toHaveText("Email or password is wrong.");
  await expect(page).toHaveURL(/\/admin\/login$/);

  // DES-003: 16 px inputs; no sideways scroll at 360 px; tap targets at least 44 px.
  await expect(page.getByLabel("Email")).toHaveCSS("font-size", "16px");
  await expect(page.getByLabel("Password")).toHaveCSS("font-size", "16px");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const box = await page.getByRole("button", { name: "Log in" }).boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(44);
});
