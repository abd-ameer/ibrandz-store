import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { createTestPhoto } from "../src/core/test/photo";
import { testPng } from "../src/core/test/png";
import { createTestProduct, deleteTestProducts } from "../src/core/test/product";
import { createTestSession, createTestStaff, deleteTestStaff, testDb } from "../src/core/test/staff";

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

test("FR-CAT-008 remove the last photo of a published product, with a warning naming the colour", async ({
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
    await expect(page.getByText("No photos: Black")).toHaveCount(0);
    await page.getByRole("button", { name: "Remove Black photo 1" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText(
      "This is Black's last photo. Black will show without a photo on the live site.",
    );
    await dialog.getByRole("button", { name: "Remove" }).click();

    await expect(page.getByTestId("photo-tile")).toHaveCount(0);
    await expect(page.getByText("No photos: Black")).toBeVisible();
    await expect(page.getByTestId("product-status")).toHaveText("Published: on the website.");
    await expectNoSidewaysScroll(page);
    await page.goto("/admin/products");
    const row = page.getByTestId("product-row").filter({ hasText: product.name });
    await expect(row).toContainText("No photos: Black");
    await expectNoSidewaysScroll(page);
  } finally {
    await deleteTestProducts([product.id]);
    await deleteTestStaff([staff.id]);
  }
});

test("FR-CAT-009 a 700 px chart is refused; a 1080 x 1350 chart reserves its space before loading", async ({
  page,
  context,
}) => {
  const staff = await createTestStaff({ name: "E2E Manager" });
  const product = await createTestProduct();
  const chart = (width: number, height: number) => ({
    name: "chart.png",
    mimeType: "image/png",
    buffer: testPng(width, height),
  });
  try {
    await page.setViewportSize({ width: 375, height: 700 });
    // Never answered, so the chart stays unloaded while it is measured.
    await page.route(/\/api\/uploads\/|res\.cloudinary\.com/, () => {});
    await signIn(context, staff.id);
    await page.goto(`/admin/products/${product.id}`);
    await expect(page.getByText("There is no chart")).toBeVisible();
    const input = page.getByLabel("Add a chart for this product only");
    const upload = page.getByRole("button", { name: "Upload chart" });

    await input.setInputFiles(chart(700, 900));
    await upload.click();
    await expect(page.getByText("Size chart must be at least 750 px wide.")).toBeVisible();

    await input.setInputFiles(chart(1080, 1350));
    await upload.click();
    await expect(page.getByText("This product has its own chart.")).toBeVisible();
    const image = page.getByRole("img", { name: "This product's size chart" });
    expect(await image.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(false);
    const box = (await image.boundingBox())!;
    expect(box.height / box.width).toBeCloseTo(5 / 4, 1);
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
