import { expect, test, type Page } from "@playwright/test";
import { createTestPhoto } from "../src/core/test/photo";
import { createTestProduct, deleteTestProducts, type TestProduct } from "../src/core/test/product";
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

    await page.goto(`/shop/${slug}-nope`);
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
  } finally {
    await deleteTestProducts([product.id]);
  }
});
