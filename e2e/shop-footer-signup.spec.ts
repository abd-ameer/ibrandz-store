import { randomBytes } from "node:crypto";
import { expect, test, type Locator } from "@playwright/test";
import { clearRateLimit, deleteTestSubscribers } from "../src/core/test/subscriber";
import { testDb } from "../src/core/test/staff";

// FR-MKT-007 footer sign-up. Projects: a 360 px phone and a laptop (playwright.config.ts).

const emails: string[] = [];
const newEmail = () => {
  const email = `e2e-${randomBytes(5).toString("hex")}@example.com`;
  emails.push(email);
  return email;
};

// The dev server gives every visitor the same IP, so the 10 an hour limit would fill up across runs.
test.beforeEach(async () => {
  await clearRateLimit("footer-signup");
});

test.afterAll(async () => {
  await deleteTestSubscribers(emails);
  await clearRateLimit("footer-signup");
});

const SUCCESS = "You're in! Watch your inbox for new drops.";
// The form holds every answer in its HTML, hidden until it applies (see footer-sign-up.tsx): look at the shown one.
const answer = (scope: Locator, text: string) => scope.locator("p:visible", { hasText: text });

test("FR-MKT-007 the footer sign-up has exactly one input and one button; joining shows the success message", async ({
  page,
}) => {
  const email = newEmail();
  await page.goto("/");
  const form = page.getByTestId("footer-signup");
  await expect(form.locator("input:not([type=hidden])")).toHaveCount(1);
  await expect(form.locator("button")).toHaveCount(1);
  await expect(form.getByRole("button", { name: "Join" })).toBeVisible();
  await expect(form.locator("input:not([type=hidden])")).toHaveCSS("font-size", "16px");

  // Retried: a tap before the page's script has run would still post the form, but keep the check steady.
  await form.getByRole("textbox").fill(email);
  await form.getByRole("button", { name: "Join" }).click();
  await expect(answer(form, SUCCESS)).toBeVisible();

  const row = await testDb().subscriber.findUniqueOrThrow({
    where: { emailLower: email },
    include: { events: true },
  });
  expect(row.status).toBe("SUBSCRIBED");
  expect(row.events.map((e) => e.source)).toEqual(["FOOTER"]);
  expect(await testDb().emailMessage.count({ where: { to: { equals: email, mode: "insensitive" } } })).toBe(
    0,
  );
});

test("FR-MKT-007 an already subscribed email shows the same message; an invalid one shows the error", async ({
  page,
}) => {
  const email = newEmail();
  await page.goto("/");
  const form = page.getByTestId("footer-signup");
  for (let i = 0; i < 2; i++) {
    await form.getByRole("textbox").fill(email);
    await form.getByRole("button", { name: "Join" }).click();
    await expect(answer(form, SUCCESS)).toBeVisible();
    await form.getByRole("textbox").fill("");
  }
  expect(await testDb().consentEvent.count({ where: { subscriber: { emailLower: email } } })).toBe(1);

  await form.getByRole("textbox").fill("not-an-email");
  await form.getByRole("button", { name: "Join" }).click();
  await expect(answer(form, "Enter a valid email address")).toBeVisible();
  await expect(answer(form, SUCCESS)).toHaveCount(0);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("FR-MKT-007 a post without JavaScript goes back to the page and the footer shows the answer", async ({
    page,
  }) => {
    const email = newEmail();
    await page.goto("/");
    const form = page.getByTestId("footer-signup");
    await form.getByRole("textbox").fill(email);
    await form.getByRole("button", { name: "Join" }).click();
    await expect(page).toHaveURL(/#footer-signup-joined$/);
    await expect(answer(page.getByTestId("footer-signup"), SUCCESS)).toBeVisible();
    await expect(page.getByRole("banner")).toBeVisible(); // the page around the form still renders
    expect(await testDb().subscriber.count({ where: { emailLower: email, status: "SUBSCRIBED" } })).toBe(1);

    await page.goto("/");
    await page.getByTestId("footer-signup").getByRole("textbox").fill("not-an-email");
    await page.getByTestId("footer-signup").getByRole("button", { name: "Join" }).click();
    await expect(page).toHaveURL(/#footer-signup-invalid$/);
    await expect(answer(page.getByTestId("footer-signup"), "Enter a valid email address")).toBeVisible();
  });
});
