import { expect, test, type Page } from "@playwright/test";
import { createTestProduct, deleteTestProducts, type TestProduct } from "../src/core/test/product";
import { testDb } from "../src/core/test/staff";

// The shell around every customer page: header, announcement bar, phone menu, footer.
// Projects: a 360 px phone and a laptop (playwright.config.ts).

const WHITE = "rgb(255, 255, 255)";
const BLACK = "rgb(20, 20, 20)";

async function expectNoSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

async function publish(product: TestProduct) {
  await testDb().product.update({
    where: { id: product.id },
    data: { status: "PUBLISHED", publishedAt: new Date() },
  });
}

async function categoryOf(product: TestProduct) {
  return testDb().category.findUniqueOrThrow({ where: { id: product.categoryId } });
}

async function openMenu(page: Page) {
  const menu = page.getByRole("dialog", { name: "Menu" });
  // Retried: a tap before the page's script has run does nothing.
  await expect(async () => {
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(menu).toBeVisible({ timeout: 1000 });
  }).toPass();
  return menu;
}

test("FR-CAT-002 a category shows in header, menu and footer only once a product in it is published", async ({
  page,
}) => {
  const product = await createTestProduct();
  try {
    const category = await categoryOf(product);
    const href = `a[href="/shop/${category.slug}"]`;

    await page.goto("/");
    await expect(page.getByTestId("newsletter-slot")).toBeAttached();
    await expect(page.locator(href)).toHaveCount(0);

    await publish(product);
    await page.reload();
    // Header row (or More) and phone menu are both inside the header.
    await expect(page.locator(`header nav[aria-label="Categories"] ${href}`)).toHaveCount(2);
    await expect(page.locator(`footer ${href}`)).toHaveCount(1);
  } finally {
    await deleteTestProducts([product.id]);
  }
});

test("DES-010 header has category links or the menu, a centred wordmark and the bag, and no search", async ({
  page,
  viewport,
}) => {
  const product = await createTestProduct();
  try {
    await publish(product);
    await page.goto("/");
    const header = page.getByRole("banner");
    const width = viewport!.width;

    const wordmark = header.getByRole("link", { name: "I-BRANDZ" });
    const box = (await wordmark.boundingBox())!;
    expect(Math.abs(box.x + box.width / 2 - width / 2)).toBeLessThanOrEqual(1);
    await expect(header.getByRole("button", { name: "Cart, 0 items" })).toBeVisible();

    if (width >= 1024) {
      await expect(header.locator('nav[aria-label="Categories"]:visible a:visible').first()).toBeVisible();
      await expect(header.getByRole("link", { name: "Track order" })).toHaveAttribute("href", "/track");
      await expect(header.getByRole("button", { name: "Open menu" })).toBeHidden();
    } else {
      await expect(header.getByRole("button", { name: "Open menu" })).toBeVisible();
      await expect(header.getByRole("link", { name: "Track order" })).toBeHidden();
    }

    await expect(page.getByRole("search")).toHaveCount(0);
    await expect(page.getByRole("searchbox")).toHaveCount(0);
    await expect(page.getByRole("link", { name: /search|account|wishlist|sign in/i })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /search|account|wishlist/i })).toHaveCount(0);
    await expectNoSidewaysScroll(page);
  } finally {
    await deleteTestProducts([product.id]);
  }
});

test("DES-012 closing the announcement bar hides it for the browser session", async ({ page, context }) => {
  await page.goto("/");
  // While the header streams in, the hidden real bar and the fallback bar can both be in the page: use the shown one.
  const bar = page.getByTestId("announcement-bar").filter({ visible: true });
  await expect(bar).toHaveCSS("background-color", BLACK);
  await expect(bar.locator("p")).toHaveCSS("color", "rgb(180, 156, 124)");

  await expect(async () => {
    await bar.getByRole("button", { name: "Close announcement" }).click({ timeout: 1000 });
    await expect(bar).toHaveCount(0, { timeout: 1000 });
  }).toPass();

  await page.reload();
  await expect(page.getByRole("banner")).toBeVisible();
  await expect(bar).toHaveCount(0);

  // A session cookie: it goes when the browser is closed.
  const cookie = (await context.cookies()).find((c) => c.name === "ibz_announcement_closed");
  expect(cookie?.expires).toBe(-1);
});

test("DES-011 header is transparent over a hero on / and white after it, and always white elsewhere", async ({
  page,
}) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const header = page.getByRole("banner");
  await expect(header).toHaveCSS("background-color", WHITE); // no hero yet

  // p3a-05 adds the real hero; until then a stand-in marked the same way.
  await page.evaluate(() => {
    const hero = document.createElement("div");
    hero.setAttribute("data-hero", "");
    hero.style.cssText = "height:600px;background:#141414";
    const main = document.querySelector("main")!;
    main.prepend(hero);
    main.style.minHeight = "3000px";
  });

  await expect(header).toHaveAttribute("data-transparent", "true");
  await expect(header).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(header).toHaveCSS("color", WHITE);
  const hero = (await page.locator("[data-hero]").boundingBox())!;
  const top = (await header.boundingBox())!;
  expect(hero.y).toBeCloseTo(top.y, 0); // the hero sits behind the header

  await page.mouse.wheel(0, 1200);
  await expect(header).toHaveAttribute("data-transparent", "false");
  await expect(header).toHaveCSS("background-color", WHITE);
  await expect(header).toHaveCSS("color", BLACK);
  expect((await header.boundingBox())!.y).toBe(0); // stays at the top

  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(header).toHaveAttribute("data-transparent", "true");

  // Any other address, even with a hero on screen.
  await page.evaluate(() => window.history.pushState(null, "", "/shop/anything"));
  await expect(header).toHaveAttribute("data-transparent", "false");
  await expect(header).toHaveCSS("background-color", WHITE);
});

test("DES-080 at 360 px the menu opens and closes, lists the categories, no sideways scroll", async ({
  page,
  viewport,
}) => {
  test.skip(viewport!.width >= 1024, "The menu is the phone header");
  const product = await createTestProduct();
  try {
    await publish(product);
    const category = await categoryOf(product);
    await page.goto("/");
    await expectNoSidewaysScroll(page);

    const menu = await openMenu(page);
    const link = menu.getByRole("link", { name: category.name });
    await expect(link).toHaveAttribute("href", `/shop/${category.slug}`);
    await expect(link).toHaveCSS("font-size", "22px");
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(48);
    await expect(menu.getByRole("link", { name: "Track my order" })).toHaveAttribute("href", "/track");
    await expect(menu.getByRole("link", { name: "Exchanges & returns" })).toBeVisible();
    await menu.getByText("Contact us").click();
    await expect(menu.getByRole("link", { name: "WhatsApp" })).toBeVisible();
    await expect(menu.getByRole("link", { name: "Instagram" })).toHaveAttribute("target", "_blank");
    // The panel has slid fully in and covers the screen.
    await expect.poll(async () => (await menu.boundingBox())!.x).toBe(0);
    expect((await menu.boundingBox())!.width).toBe(360);
    await expectNoSidewaysScroll(page);

    await menu.getByRole("button", { name: "Close" }).click();
    await expect(menu).toBeHidden();
    await openMenu(page);
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();

    // A tablet turned sideways with the menu open: still on screen, so it can still be closed.
    await openMenu(page);
    await page.setViewportSize({ width: 1024, height: 768 });
    await menu.getByRole("button", { name: "Close" }).click();
    await expect(menu).toBeHidden();
  } finally {
    await deleteTestProducts([product.id]);
  }
});

test("DES-070 DES-005 footer columns, legal links and 44 px tap targets", async ({ page, viewport }) => {
  const product = await createTestProduct();
  try {
    await publish(product);
    const category = await categoryOf(product);
    await page.goto("/");
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("heading", { name: "Get early access to new collections" })).toBeVisible();
    for (const [name, href] of [
      ["Refund Policy", "/refund-policy"],
      ["Privacy Policy", "/privacy-policy"],
      ["Terms and Conditions", "/terms"],
    ] as const) {
      await expect(footer.getByRole("link", { name })).toHaveAttribute("href", href);
    }
    await expect(footer.getByText(/cookie/i)).toHaveCount(0);

    const categoryLink = footer.getByRole("link", { name: category.name });
    if (viewport!.width < 1024) {
      await expect(categoryLink).toBeHidden();
      for (const title of ["Shop", "Help", "Follow"]) {
        await expect(async () => {
          await footer.getByRole("button", { name: title }).click();
          await expect(footer.getByRole("button", { name: title })).toHaveAttribute("aria-expanded", "true", {
            timeout: 1000,
          });
        }).toPass();
      }
    }
    await expect(categoryLink).toBeVisible();

    const targets = page.locator(
      "header a:visible, header button:visible, footer a:visible, footer button:visible, [data-testid=announcement-bar] button:visible",
    );
    expect(await targets.count()).toBeGreaterThan(5);
    for (const target of await targets.all()) {
      const box = (await target.boundingBox())!;
      expect(box.height, await target.innerText()).toBeGreaterThanOrEqual(44);
    }
    await expectNoSidewaysScroll(page);
  } finally {
    await deleteTestProducts([product.id]);
  }
});
