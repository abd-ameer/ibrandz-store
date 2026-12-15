import { expect, test, type Page } from "@playwright/test";
import { applyStockMovement } from "../src/core/stock/apply-stock-movement";
import { createTestPhoto } from "../src/core/test/photo";
import { createTestProduct, deleteTestProducts, type TestProduct } from "../src/core/test/product";
import { testDb } from "../src/core/test/staff";

// The product page: gallery, colour and size picking, sold out, size guide, real 404s.
// Projects: a 360 px phone and a laptop (playwright.config.ts).

async function expectNoSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

async function publish(id: string) {
  await testDb().product.update({ where: { id }, data: { status: "PUBLISHED", publishedAt: new Date() } });
}

async function setStock(product: TestProduct, colour: string, size: string, stock: number) {
  const variant = product.variants.find((v) => v.colour === colour && v.size === size)!;
  if (stock <= 0) return;
  await testDb().$transaction((tx) =>
    applyStockMovement(tx, { variantId: variant.id, change: stock, reason: "INITIAL_IMPORT", staffId: null }),
  );
}

const slugFor = async (id: string) =>
  (await testDb().product.findUniqueOrThrow({ where: { id }, select: { slug: true } })).slug;

/** A tap before the page's script has run does nothing: retry until the expected change shows. */
async function tapUntil(tap: () => Promise<void>, shown: () => Promise<void>) {
  await expect(async () => {
    await tap();
    await shown();
  }).toPass();
}

/** Scroll to the bottom again until `shown` holds: the observer starts once the page's script has run. */
async function scrollToBottomUntil(page: Page, shown: () => Promise<void>) {
  await tapUntil(() => page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)), shown);
}

test("FR-CAT-011 a Draft product, an unknown product and an unknown category are a real HTTP 404", async ({
  page,
}) => {
  const product = await createTestProduct();
  try {
    const slug = await slugFor(product.id);
    const category = (await testDb().category.findUniqueOrThrow({ where: { id: product.categoryId } })).slug;

    // Draft: "Product not found", status 404.
    const draft = await page.goto(`/products/${slug}`);
    expect(draft!.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Product not found" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Back to the home page" }).first()).toHaveAttribute(
      "href",
      "/",
    );
    await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
    await expect(page.getByRole("link", { name: "I-BRANDZ" }).first()).toBeVisible(); // inside the shop header

    const unknown = await page.goto("/products/no-such-product-anywhere");
    expect(unknown!.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Product not found" })).toBeVisible();

    const noCategory = await page.goto(`/shop/${category}-nope`);
    expect(noCategory!.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();

    // Publishing shows it straight away, with status 200.
    await publish(product.id);
    const live = await page.goto(`/products/${slug}`);
    expect(live!.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: product.name })).toBeVisible();
    const open = await page.goto(`/shop/${category}`);
    expect(open!.status()).toBe(200);
  } finally {
    await deleteTestProducts([product.id]);
  }
});

test("FR-CAT-007 FR-CAT-008 pick a colour and a size: photos, sold out, notify, price stays", async ({
  page,
}) => {
  const product = await createTestProduct({ sizes: ["M", "L"], colours: ["Black", "White"], price: 2490 });
  try {
    await createTestPhoto({ productId: product.id, colour: "Black" });
    await createTestPhoto({ productId: product.id, colour: "Black" });
    for (let i = 0; i < 3; i++) await createTestPhoto({ productId: product.id, colour: "White" });
    await setStock(product, "Black", "M", 0); // Black / M sold out
    await setStock(product, "Black", "L", 2);
    await setStock(product, "White", "M", 3);
    await setStock(product, "White", "L", 0);
    // L is switched off in White: not offered at all (FR-CAT-006).
    await testDb().variant.update({
      where: { id: product.variants.find((v) => v.colour === "White" && v.size === "L")!.id },
      data: { enabled: false },
    });
    await publish(product.id);

    await page.goto(`/products/${await slugFor(product.id)}`);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(product.name);
    await expect(page.getByText("LKR 2,490").first()).toBeVisible();
    await expect(page.getByText("Fit:")).toBeVisible();

    // Black first: its two photos, M is Sold out, L is not.
    const counter = page.getByTestId("gallery-counter");
    await expect(counter).toHaveText("1 / 2");
    const sizeM = page.getByRole("button", { name: "M sold out" });
    await expect(sizeM).toBeVisible();
    await expect(page.getByRole("button", { name: "L", exact: true })).toBeVisible();
    for (const target of [sizeM, page.getByRole("button", { name: "L", exact: true })]) {
      expect((await target.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }

    // The sold-out size can be chosen, and then "Notify me" replaces Add to cart.
    const add = page.getByRole("button", { name: "Add to cart", exact: true });
    const notify = page.getByRole("button", { name: "Notify me when back in stock", exact: true });
    await tapUntil(
      () => sizeM.click(),
      () => expect(notify.first()).toBeVisible({ timeout: 1500 }),
    );
    await expect(add).toHaveCount(0);
    await expect(page.getByTestId("stock-note")).toHaveText("Sold out");

    // White: M is selectable and the gallery shows White's three photos; L is gone.
    await page.getByRole("button", { name: "White" }).click();
    await expect(counter).toHaveText("1 / 3");
    await expect(page.getByRole("button", { name: "L", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "M", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "M", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.getByTestId("stock-note")).toHaveText("In stock");
    await expect(add).toBeVisible();
    await expect(notify).toHaveCount(0);
    await expect(page.getByText("LKR 2,490").first()).toBeVisible(); // one price (FR-CAT-005)

    // Black has no photos swapped in by accident: back to Black shows its two.
    await page.getByRole("button", { name: "Black" }).click();
    await expect(counter).toHaveText("1 / 2");
    await expectNoSidewaysScroll(page);
  } finally {
    await deleteTestProducts([product.id]);
  }
});

test("FR-CAT-007 Add to cart with no size asks to choose a size", async ({ page }) => {
  const product = await createTestProduct({ sizes: ["M", "L"] });
  try {
    await setStock(product, "Black", "M", 2);
    await publish(product.id);
    await page.goto(`/products/${await slugFor(product.id)}`);

    const add = page.getByRole("button", { name: "Add to cart", exact: true });
    await expect(page.getByRole("alert").filter({ hasText: "Choose a size" })).toHaveCount(0);
    await tapUntil(
      () => add.click(),
      () =>
        expect(page.getByRole("alert").filter({ hasText: "Choose a size" })).toBeVisible({ timeout: 1500 }),
    );
    await page.getByRole("button", { name: "M", exact: true }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Choose a size" })).toHaveCount(0);
    await expect(page.getByTestId("stock-note")).toHaveText("In stock");
  } finally {
    await deleteTestProducts([product.id]);
  }
});

test("FR-CAT-008 a colour with no photos shows the plain box and can still be chosen", async ({ page }) => {
  const product = await createTestProduct({ colours: ["Black", "White"] });
  try {
    await createTestPhoto({ productId: product.id, colour: "Black" });
    await setStock(product, "Black", "M", 1);
    await setStock(product, "White", "M", 1);
    await publish(product.id);
    await page.goto(`/products/${await slugFor(product.id)}`);

    await expect(page.getByTestId("gallery-photo")).toHaveCount(1);
    await page.getByRole("button", { name: "White" }).click();
    await expect(page.getByTestId("gallery-photo")).toHaveCount(0);
    await expect(page.getByTestId("no-photo-box").first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Add to cart", exact: true })).toBeVisible();
  } finally {
    await deleteTestProducts([product.id]);
  }
});

test("FR-CAT-009 Size guide: the product's chart, else the category's, else no link", async ({ page }) => {
  const product = await createTestProduct();
  try {
    await setStock(product, "Black", "M", 1);
    await publish(product.id);
    const url = `/products/${await slugFor(product.id)}`;

    await page.goto(url);
    await expect(page.getByRole("button", { name: "Add to cart", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Size guide" })).toHaveCount(0);

    await testDb().category.update({
      where: { id: product.categoryId },
      data: { sizeChartKey: "test/category-chart.png", sizeChartWidth: 1080, sizeChartHeight: 1350 },
    });
    await page.reload();
    const link = page.getByRole("button", { name: "Size guide" });
    const drawer = page.getByRole("dialog", { name: "Size guide" });
    await tapUntil(
      () => link.click(),
      () => expect(drawer).toBeVisible({ timeout: 1500 }),
    );
    const chart = drawer.getByRole("img");
    await expect(chart).toHaveAttribute("src", /category-chart/);
    await expect(chart).toHaveAttribute("width", "1080");
    await expect(chart).toHaveAttribute("height", "1350");
    await drawer.getByRole("button", { name: "Close" }).click();
    await expect(drawer).toBeHidden();

    await testDb().product.update({
      where: { id: product.id },
      data: { sizeChartKey: "test/own-chart.png", sizeChartWidth: 900, sizeChartHeight: 900 },
    });
    await page.reload();
    await tapUntil(
      () => link.click(),
      () => expect(drawer).toBeVisible({ timeout: 1500 }),
    );
    await expect(drawer.getByRole("img")).toHaveAttribute("src", /own-chart/);
  } finally {
    await deleteTestProducts([product.id]);
  }
});

test("FR-CAT-007 sticky: a phone bar once the main button is out of view, a laptop column that stays in view", async ({
  page,
}, testInfo) => {
  const product = await createTestProduct({ sizes: ["M", "L"] });
  try {
    await setStock(product, "Black", "M", 2);
    await createTestPhoto({ productId: product.id });
    await testDb().product.update({
      where: { id: product.id },
      data: { description: "A plain tee. ".repeat(40) },
    });
    await publish(product.id);
    await page.goto(`/products/${await slugFor(product.id)}`);
    const bar = page.getByTestId("sticky-bar");
    const main = page.getByRole("button", { name: "Add to cart", exact: true }).first();
    await expect(main).toBeVisible(); // the product has streamed in: scrolling before that scrolls a short page
    await expectNoSidewaysScroll(page);
    if (testInfo.project.name.startsWith("laptop")) {
      // DES-051: the bar is for phones only; the right column stays in view while the page scrolls.
      await page.evaluate(() => window.scrollTo(0, 100));
      await expect(bar).toBeHidden();
      const before = (await page.getByRole("heading", { level: 1 }).boundingBox())!.y;
      await page.evaluate(() => window.scrollTo(0, 160));
      const after = (await page.getByRole("heading", { level: 1 }).boundingBox())!.y;
      expect(Math.abs(after - before)).toBeLessThan(2);
      return;
    }

    // Phone: no size yet, so the bar says "Choose a size" and scrolls back up to the sizes.
    await scrollToBottomUntil(page, () => expect(bar).toBeVisible({ timeout: 1500 }));
    await expect(bar).toContainText("LKR 1,000");
    const choose = bar.getByRole("button", { name: "Choose a size" });
    await expect(choose).toBeVisible();
    expect((await choose.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await tapUntil(
      () => choose.click(),
      async () => {
        await expect(page.getByRole("button", { name: "M", exact: true })).toBeInViewport({ timeout: 1500 });
      },
    );
    await page.getByRole("button", { name: "M", exact: true }).click();
    await expect(main).toBeInViewport();
    await expect(bar).toBeHidden(); // the main button is in view again
    await scrollToBottomUntil(page, () =>
      expect(bar.getByRole("button", { name: "Add to cart" })).toBeVisible({ timeout: 1500 }),
    );
    await expectNoSidewaysScroll(page);
  } finally {
    await deleteTestProducts([product.id]);
  }
});
