import { expect, test, type Page } from "@playwright/test";
import { createTestPhoto } from "../src/core/test/photo";
import { createTestProduct, deleteTestProducts, type TestProduct } from "../src/core/test/product";
import { applyStockMovement } from "../src/core/stock/apply-stock-movement";
import { testDb } from "../src/core/test/staff";

// The category page: cards, Load more, Sold out, empty and unknown addresses.
// Projects: a 360 px phone and a laptop (playwright.config.ts).

async function expectNoSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

const slugOf = async (product: TestProduct) =>
  (await testDb().category.findUniqueOrThrow({ where: { id: product.categoryId } })).slug;

async function publish(id: string, publishedAt = new Date()) {
  await testDb().product.update({ where: { id }, data: { status: "PUBLISHED", publishedAt } });
}

test("FR-CAT-013 open a category, Load more shows the rest, open a card", async ({ page }) => {
  const product = await createTestProduct({ colours: ["Black", "White"], price: 2490 });
  const ids = [product.id];
  try {
    await createTestPhoto({ productId: product.id, colour: "Black" });
    await publish(product.id, new Date(Date.UTC(2026, 0, 30))); // the newest: the first card
    const rest = await testDb().product.createManyAndReturn({
      data: Array.from({ length: 29 }, (_, i) => ({
        name: `Test paging product with a long name ${product.id} ${i}`,
        slug: `test-paging-${product.id}-${i}`,
        categoryId: product.categoryId,
        fitId: product.fitId,
        price: 1000,
        status: "PUBLISHED" as const,
        publishedAt: new Date(Date.UTC(2026, 0, i + 1)),
      })),
      select: { id: true },
    });
    ids.push(...rest.map((p) => p.id));

    await page.goto(`/shop/${await slugOf(product)}`);
    const cards = page.getByTestId("product-card");
    await expect(cards).toHaveCount(24);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("30");

    const first = cards.first();
    await expect(first).toContainText(product.name);
    await expect(first).toContainText("LKR 2,490");
    await expect(first).toContainText("2 colours");
    await expect(first.getByTestId("swatch")).toHaveCount(0); // no swatch colours: the count only
    const box = (await first.locator("div").first().boundingBox())!;
    expect(box.height / box.width).toBeCloseTo(4 / 3, 1);
    await expectNoSidewaysScroll(page);

    const loadMore = page.getByRole("button", { name: "Load more" });
    expect((await loadMore.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    // Retried: a tap before the page's script has run does nothing.
    await expect(async () => {
      if (await loadMore.isVisible()) await loadMore.click();
      await expect(cards).toHaveCount(30, { timeout: 2000 });
    }).toPass();
    await expect(loadMore).toHaveCount(0);
    await expectNoSidewaysScroll(page);

    await first.click();
    await expect(page).toHaveURL(new RegExp(`/products/${await slugFor(product.id)}$`));
  } finally {
    await deleteTestProducts(ids);
  }
});

const slugFor = async (id: string) =>
  (await testDb().product.findUniqueOrThrow({ where: { id }, select: { slug: true } })).slug;

test("FR-CAT-018 FR-CAT-011 a sold-out card has a badge; an empty category says so; unknown address", async ({
  page,
}) => {
  const product = await createTestProduct();
  try {
    const slug = await slugOf(product);
    await page.goto(`/shop/${slug}`);
    await expect(page.getByText("Nothing here yet")).toBeVisible();
    await expect(page.locator("main").getByRole("link", { name: "Back to the home page" })).toHaveAttribute(
      "href",
      "/",
    );
    await expect(page.getByTestId("product-card")).toHaveCount(0);
    await expectNoSidewaysScroll(page);

    await publish(product.id);
    await page.reload();
    const card = page.getByTestId("product-card");
    await expect(card).toHaveCount(1); // straight away
    await expect(card.getByText("Sold out")).toBeVisible();
    await expect(card.getByTestId("no-photo-box")).toBeVisible();
    const current = page.getByRole("navigation", { name: "Shop categories" }).locator("[aria-current=page]");
    await expect(current).toHaveAttribute("href", `/shop/${slug}`);

    const missing = await page.goto(`/shop/${slug}-nope`);
    expect(missing!.status()).toBe(404); // a real 404 from src/proxy.ts, not 200
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
  } finally {
    await deleteTestProducts([product.id]);
  }
});

test("FR-CAT-014 FR-CAT-015 open the drawer, pick a size and a sort: the URL and the grid update", async ({
  page,
}) => {
  const small = await createTestProduct({ sizes: ["M", "L"], price: 1000 });
  const dear = await createTestProduct({ sizes: ["L"], price: 3000 });
  const ids = [small.id, dear.id];
  try {
    const slug = await slugOf(small);
    // Both products live in one category.
    await testDb().product.update({ where: { id: dear.id }, data: { categoryId: small.categoryId } });
    for (const product of [small, dear]) {
      await publish(product.id);
      await testDb().$transaction((tx) =>
        applyStockMovement(tx, {
          variantId: product.variants[0]!.id,
          change: 3,
          reason: "INITIAL_IMPORT",
          staffId: null,
        }),
      );
    }

    await page.goto(`/shop/${slug}`);
    const cards = page.getByTestId("product-card");
    await expect(cards).toHaveCount(2);
    await expect(page.getByText("2 products", { exact: true })).toBeVisible();

    const drawer = page.getByRole("dialog", { name: "Filter & Sort" });
    const open = page.getByRole("button", { name: "Filter & Sort" });
    // Retried: a tap before the page's script has run does nothing.
    await expect(async () => {
      if (!(await drawer.isVisible())) await open.click();
      await expect(drawer).toBeVisible({ timeout: 1000 });
    }).toPass();

    // Only the sizes of this category's Published products, no colour filter, no search (invariant 7).
    await expect(drawer.getByRole("checkbox", { name: "XS" })).toHaveCount(0);
    await expect(drawer.getByText(/colour/i)).toHaveCount(0);
    await expect(drawer.getByRole("searchbox")).toHaveCount(0);

    // Invariant 9: 44 px taps, 16 px text in the boxes.
    for (const control of [
      drawer.getByRole("checkbox", { name: "M" }),
      drawer.getByRole("radio", { name: "Newest" }),
      drawer.getByRole("button", { name: "Show 2 products" }),
    ]) {
      expect(
        (await control.locator("xpath=ancestor-or-self::*[self::label or self::button][1]").boundingBox())!
          .height,
      ).toBeGreaterThanOrEqual(44);
    }
    for (const box of [drawer.getByLabel("Min"), drawer.getByLabel("Max")]) {
      expect(await box.evaluate((el) => getComputedStyle(el).fontSize)).toBe("16px");
    }

    await drawer.getByRole("checkbox", { name: "M" }).check();
    await drawer.getByRole("radio", { name: "Price: high to low" }).check();
    await drawer.getByRole("button", { name: "Show 1 product", exact: true }).click(); // the live count
    await expect(page).toHaveURL(/\?sort=price-desc&size=M$/);
    await expect(cards).toHaveCount(1);
    await expect(cards.first()).toContainText(small.name);
    await expect(page.getByRole("button", { name: "Filter & Sort (1)" })).toBeVisible();
    await expect(page.getByText("1 product", { exact: true })).toBeVisible();
    await expectNoSidewaysScroll(page);

    // "Clear all" applies at once: no tap on Show, the whole list is back and the sort is Newest again.
    await open.click();
    await drawer.getByRole("button", { name: "Clear all" }).click();
    await expect(page).toHaveURL(`/shop/${slug}`);
    await expect(cards).toHaveCount(2);
    await expect(drawer).toBeHidden();

    // A price range with nothing in it shows the empty block; "Clear filters" keeps the sort.
    await page.goto(`/shop/${slug}?sort=price-desc&size=M&min=9000`);
    await expect(page.getByText("No products match these filters")).toBeVisible();
    await expect(cards).toHaveCount(0);
    await expect(async () => {
      await page.getByRole("button", { name: "Clear filters" }).click();
      await expect(page).toHaveURL(`/shop/${slug}?sort=price-desc`, { timeout: 2000 });
    }).toPass();
    await expect(cards).toHaveCount(2);
    await expect(cards.first()).toContainText(dear.name); // Price: high to low
  } finally {
    await deleteTestProducts(ids);
  }
});
