import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { createTestProduct, deleteTestProducts } from "../src/core/test/product";
import { createTestSession, createTestStaff, deleteTestStaff } from "../src/core/test/staff";

// Photos per colour and size charts, on a 360 px phone and a laptop (FR-ADM-011).

// 1x1 PNG
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);
const png = { name: "photo.png", mimeType: "image/png", buffer: PNG };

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

test("FR-CAT-008 upload two photos to one colour and reorder them", async ({ page, context }) => {
  const staff = await createTestStaff({ name: "E2E Manager" });
  const product = await createTestProduct({ colours: ["Black"] });
  try {
    await signIn(context, staff.id);
    await page.goto(`/admin/products/${product.id}`);
    const black = page.getByRole("group", { name: /^Black/ });
    const tiles = black.getByTestId("photo-tile");
    const input = black.getByLabel("Add a photo for Black");
    const upload = black.getByRole("button", { name: "Upload photo" });

    await input.setInputFiles({ name: "moving.gif", mimeType: "image/gif", buffer: PNG });
    await expect(black.getByText("Please choose a JPG, PNG or WEBP photo.")).toBeVisible();
    await expect(upload).toBeDisabled();

    for (const count of [1, 2]) {
      await input.setInputFiles(png);
      await expect(black.getByRole("img", { name: "Chosen photo" })).toBeVisible();
      await upload.click();
      await expect(tiles).toHaveCount(count);
    }
    const sources = () => tiles.locator("img").evaluateAll((all) => all.map((i) => i.getAttribute("src")));
    const [first, second] = await sources();

    const later = black.getByRole("button", { name: "Move Black photo 1 later" });
    expect((await later.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await later.click();
    await expect.poll(sources).toEqual([second, first]);
    await page.reload();
    await expect.poll(sources).toEqual([second, first]);
    await expectNoSidewaysScroll(page);

    // Removing asks first; it also leaves no file behind.
    for (const left of [1, 0]) {
      await black.getByRole("button", { name: "Remove Black photo 1" }).click();
      await page.getByRole("dialog").getByRole("button", { name: "Remove" }).click();
      await expect(tiles).toHaveCount(left);
    }
  } finally {
    await deleteTestProducts([product.id]);
    await deleteTestStaff([staff.id]);
  }
});

test("FR-CAT-009 upload and remove a product size chart", async ({ page, context }) => {
  const staff = await createTestStaff({ name: "E2E Manager" });
  const product = await createTestProduct();
  try {
    await signIn(context, staff.id);
    await page.goto(`/admin/products/${product.id}`);
    await expect(page.getByText("There is no chart")).toBeVisible();
    await page.getByLabel("Add a chart for this product only").setInputFiles(png);
    await page.getByRole("button", { name: "Upload chart" }).click();
    await expect(page.getByText("This product has its own chart.")).toBeVisible();
    await expectNoSidewaysScroll(page);
    await page.getByRole("button", { name: "Remove this product's size chart" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Remove" }).click();
    await expect(page.getByText("There is no chart")).toBeVisible();

    await page.goto("/admin/size-charts");
    await expect(page.getByRole("heading", { name: "Size charts" })).toBeVisible();
    await expect(page.getByTestId("chart-row").first()).toBeVisible();
    await expectNoSidewaysScroll(page);
  } finally {
    await deleteTestProducts([product.id]);
    await deleteTestStaff([staff.id]);
  }
});
