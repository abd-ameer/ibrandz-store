import { expect, test, type Page } from "@playwright/test";
import { applyStockMovement } from "../src/core/stock/apply-stock-movement";
import { createTestPhoto } from "../src/core/test/photo";
import { createTestProduct, deleteTestProducts, type TestProduct } from "../src/core/test/product";
import { testDb } from "../src/core/test/staff";

// The home page (p3a-05): hero, New in, category tiles, brand strip. Projects: a 360 px phone and a laptop.
// Both projects run at once on one database, so each product gets its own date and names are compared, never
// counts of the whole shop.

const BLACK = "rgb(20, 20, 20)";
const WHITE = "rgb(255, 255, 255)";
const CHAMPAGNE = "rgb(180, 156, 124)";

async function publish(product: TestProduct, publishedAt: Date, stock = 0) {
  const db = testDb();
  if (stock > 0) {
    await db.$transaction((tx) =>
      applyStockMovement(tx, {
        variantId: product.variants[0].id,
        change: stock,
        reason: "INITIAL_IMPORT",
        staffId: null,
      }),
    );
  }
  await db.product.update({ where: { id: product.id }, data: { status: "PUBLISHED", publishedAt } });
}

async function expectNoSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

test("FR-CAT-015 New in shows at most 12 Published products, newest first, no Drafts", async ({
  page,
}, testInfo) => {
  // Dates far in the future: newer than any product another test publishes. The phone and the laptop run
  // together, so their dates interleave (offset by project) and are all different.
  const offset = testInfo.project.name === "phone-360" ? 0 : 1;
  const when = (i: number) => new Date(Date.UTC(2100, 0, 1 + i * 2 + offset));
  const products: TestProduct[] = [];
  try {
    // 13 Published, with stock so they sort ahead of sold-out products (FR-CAT-018), plus a newer Draft.
    for (let i = 0; i < 13; i++) {
      const product = await createTestProduct();
      // One category for all of them, so the header and tiles of tests running at the same time stay calm.
      if (products[0]) {
        await testDb().product.update({ where: { id: product.id }, data: { categoryId: products[0].categoryId } });
      }
      products.push(product);
      await publish(product, when(i), 3);
    }
    const draft = await createTestProduct();
    products.push(draft);
    await testDb().product.update({ where: { id: draft.id }, data: { publishedAt: when(20) } });

    await page.goto("/");
    const cards = page.getByTestId("new-in-row").getByTestId("product-card");
    await expect(cards).toHaveCount(12);
    const shown = await cards.locator("span.line-clamp-2").allTextContents();

    expect(shown).not.toContain(draft.name);
    // The oldest of the 13 has 12 newer ones of ours ahead of it, so it never makes the 12.
    expect(shown).not.toContain(products[0].name);
    // Newest first: our products appear in falling order of date.
    const order = products.slice(0, 13).map((p) => p.name);
    const ours = shown.filter((n) => order.includes(n));
    expect(ours).toEqual([...ours].sort((a, b) => order.indexOf(b) - order.indexOf(a)));
    expect(ours.length).toBeGreaterThan(0);
  } finally {
    await deleteTestProducts(products.map((p) => p.id));
  }
});

test("DES-020 one tile per category with a Published product, each linking to its category page", async ({
  page,
}) => {
  const published = await createTestProduct();
  const draftOnly = await createTestProduct();
  try {
    await publish(published, new Date(), 2);
    await createTestPhoto({ productId: published.id });
    const category = await testDb().category.findUniqueOrThrow({ where: { id: published.categoryId } });
    const draftCategory = await testDb().category.findUniqueOrThrow({ where: { id: draftOnly.categoryId } });

    await page.goto("/");
    const tiles = page.getByTestId("category-tile");
    const tile = tiles.filter({ hasText: category.name });
    await expect(tile).toHaveCount(1);
    await expect(tile).toHaveAttribute("href", `/shop/${category.slug}`);
    // 11 §7: the category's best product photo on #F7F7F7 with black text, no black tile.
    await expect(tile).toHaveCSS("background-color", "rgb(247, 247, 247)");
    await expect(tile).toHaveCSS("color", BLACK);
    await expect(tile.locator("img")).toHaveCount(1);
    await expect(tiles.filter({ hasText: draftCategory.name })).toHaveCount(0);

    // One tile per category: no address twice. (Other tests publish categories at the same time, so the
    // whole list is not compared.)
    const tileLinks = await tiles.evaluateAll((els) => els.map((e) => e.getAttribute("href")));
    expect(new Set(tileLinks).size).toBe(tileLinks.length);

    await tile.click();
    await expect(page).toHaveURL(`/shop/${category.slug}`);
  } finally {
    await deleteTestProducts([published.id, draftOnly.id]);
  }
});

test("DES-022 the brand strip is black with a champagne label; no champagne on a white area", async ({
  page,
}) => {
  await page.goto("/");
  const strip = page.locator("[data-brand-strip]");
  await expect(strip).toBeVisible(); // it streams in after the hero
  await expect(strip).toHaveCSS("background-color", BLACK);
  await expect(strip.getByText("I-BRANDZ", { exact: true })).toHaveCSS("color", CHAMPAGNE);
  await expect(strip.locator("li").first()).toContainText("Delivery across Sri Lanka");
  await expect(strip.locator("li")).toHaveCount(3);
  await expect(strip.locator("li > span").first()).toHaveCSS("background-color", CHAMPAGNE);

  // Champagne anywhere in the page body outside the black hero and the black strip is a breach (DES-102).
  const breaches = await page.evaluate((champagne) => {
    const props = ["color", "backgroundColor", "borderTopColor", "borderBottomColor", "outlineColor"] as const;
    return [...document.querySelectorAll("main *, footer *")]
      .filter((el) => !el.closest("[data-hero], [data-brand-strip]"))
      .filter((el) => {
        const style = getComputedStyle(el);
        return props.some((p) => style[p] === champagne);
      })
      .map((el) => el.tagName + "." + el.className);
  }, CHAMPAGNE);
  expect(breaches).toEqual([]);

  // The hero is black too: champagne eyebrow and rule, white headline.
  const hero = page.locator("[data-hero]");
  await expect(hero).toHaveCSS("background-color", BLACK);
  await expect(hero.getByRole("heading", { level: 1 })).toHaveCSS("color", WHITE);
  await expect(hero.locator("p")).toHaveCSS("color", CHAMPAGNE);
  const rule = await hero.locator("span[aria-hidden]").boundingBox();
  expect(Math.round(rule!.width)).toBe(40);
  expect(Math.round(rule!.height)).toBe(1);
});

test("DES-011 DES-020 at 360 px the header is transparent over the hero, white after scrolling, no sideways scroll", async ({
  page,
  viewport,
}) => {
  test.skip(viewport!.width >= 1024, "Phone check");
  const products: TestProduct[] = [];
  try {
    for (let i = 0; i < 4; i++) {
      const product = await createTestProduct();
      products.push(product);
      await publish(product, new Date(Date.UTC(2099, 0, 1 + i)), 2);
    }
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    const header = page.getByRole("banner");
    await expect(header).toHaveAttribute("data-transparent", "true");
    await expect(header).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expectNoSidewaysScroll(page);

    // The card row scrolls inside itself, and its cards are 2.1 across.
    const row = page.getByTestId("new-in-row");
    const first = (await row.getByTestId("product-card").first().boundingBox())!;
    expect(Math.abs(first.width - 360 / 2.1)).toBeLessThan(4);
    await expect(row.getByTestId("product-card").first().locator("..")).toBeVisible();

    // Every tap target on the first screen: the header buttons and the hero links.
    for (const link of await page.locator("[data-hero] a").all()) {
      expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }

    await page.evaluate(() => window.scrollTo(0, document.querySelector("[data-hero]")!.clientHeight + 200));
    await expect(header).toHaveAttribute("data-transparent", "false");
    await expect(header).toHaveCSS("background-color", WHITE);
    await expectNoSidewaysScroll(page);
  } finally {
    await deleteTestProducts(products.map((p) => p.id));
  }
});

test("DES-020 on a laptop the Previous and Next arrows move the New in row", async ({ page, viewport }) => {
  test.skip(viewport!.width < 1024, "Arrows are for the laptop");
  const products: TestProduct[] = [];
  try {
    for (let i = 0; i < 8; i++) {
      const product = await createTestProduct();
      products.push(product);
      await publish(product, new Date(Date.UTC(2099, 6, 1 + i)), 2);
    }
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    const row = page.getByTestId("new-in-row");
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect.poll(() => row.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
    await page.getByRole("button", { name: "Previous", exact: true }).click();
    await expect.poll(() => row.evaluate((el) => el.scrollLeft)).toBe(0);
    await expectNoSidewaysScroll(page);
  } finally {
    await deleteTestProducts(products.map((p) => p.id));
  }
});
