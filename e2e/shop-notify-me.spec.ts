import { randomBytes } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { deleteTestAlerts } from "../src/core/test/alert";
import { createTestProduct, deleteTestProducts } from "../src/core/test/product";
import { testDb } from "../src/core/test/staff";
import { clearRateLimit, deleteTestSubscribers } from "../src/core/test/subscriber";

// FR-MKT-001 Notify me form on the product page. Projects: a 360 px phone and a laptop (playwright.config.ts).

const emails: string[] = [];
const newEmail = () => {
  const email = `e2e-${randomBytes(5).toString("hex")}@example.com`;
  emails.push(email);
  return email;
};

// The dev server gives every visitor the same IP, so the 10 an hour limit would fill up across runs.
test.beforeEach(async () => {
  await clearRateLimit("back-in-stock");
});
test.afterAll(async () => {
  await deleteTestAlerts(emails);
  await deleteTestSubscribers(emails);
  await clearRateLimit("back-in-stock");
});

/** Black / M is sold out (stock 0 is the default); the page is Published. */
async function soldOutProduct() {
  const product = await createTestProduct({ sizes: ["M"], colours: ["Black"] });
  await testDb().product.update({
    where: { id: product.id },
    data: { status: "PUBLISHED", publishedAt: new Date() },
  });
  const { slug } = await testDb().product.findUniqueOrThrow({ where: { id: product.id }, select: { slug: true } });
  return { product, slug };
}

/** A tap before the page's script has run does nothing: retry until the form shows. */
async function openForm(page: Page) {
  const form = page.getByTestId("notify-me-form");
  await expect(async () => {
    await page.getByRole("button", { name: "M sold out" }).click();
    await page.getByRole("button", { name: "Notify me when back in stock", exact: true }).first().click();
    await expect(form).toBeVisible({ timeout: 1500 });
  }).toPass();
  return form;
}

test("FR-MKT-001 pick a sold-out size, submit the form, see the message; the box starts unticked", async ({
  page,
}) => {
  const { product, slug } = await soldOutProduct();
  const email = newEmail();
  try {
    await page.goto(`/products/${slug}`);
    const form = await openForm(page);

    await expect(form.getByText("This size is sold out. Get an email when it's back.")).toBeVisible();
    const box = form.getByRole("checkbox", { name: "Also send me new drops and arrivals" });
    await expect(box).not.toBeChecked();
    const field = form.getByRole("textbox");
    await expect(field).toHaveAttribute("type", "email");
    await expect(field).toHaveAttribute("inputmode", "email");
    await expect(field).toHaveCSS("font-size", "16px");
    for (const target of [field, box.locator(".."), form.getByRole("button", { name: "Notify me" })]) {
      expect((await target.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);

    // An invalid email: the error shows under the field, nothing is saved.
    await field.fill("not-an-email");
    await form.getByRole("button", { name: "Notify me" }).click();
    await expect(form.getByRole("alert")).toHaveText("Enter a valid email address");

    await field.fill(email);
    await form.getByRole("button", { name: "Notify me" }).click();
    await expect(page.getByTestId("notify-me-done")).toHaveText("We'll email you when Black / M is back.");
    await expect(page.getByTestId("notify-me-form")).toHaveCount(0);

    // Unticked: the alert is saved for that variant, the email is not on the list.
    const alerts = await testDb().alert.findMany({ where: { emailLower: email } });
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({ variantId: product.variants[0]!.id, status: "ACTIVE" });
    expect(await testDb().subscriber.count({ where: { emailLower: email } })).toBe(0);
  } finally {
    await deleteTestProducts([product.id]);
  }
});

test("FR-MKT-001 ticking the box subscribes the email with source Back-in-stock form", async ({ page }) => {
  const { product, slug } = await soldOutProduct();
  const email = newEmail();
  try {
    await page.goto(`/products/${slug}`);
    const form = await openForm(page);
    await form.getByRole("textbox").fill(email);
    await form.getByRole("checkbox", { name: "Also send me new drops and arrivals" }).check();
    await form.getByRole("button", { name: "Notify me" }).click();
    await expect(page.getByTestId("notify-me-done")).toHaveText("We'll email you when Black / M is back.");

    const subscriber = await testDb().subscriber.findUniqueOrThrow({
      where: { emailLower: email },
      include: { events: true },
    });
    expect(subscriber.status).toBe("SUBSCRIBED");
    expect(subscriber.events[0]).toMatchObject({ source: "BACK_IN_STOCK_FORM" });
  } finally {
    await deleteTestProducts([product.id]);
  }
});
