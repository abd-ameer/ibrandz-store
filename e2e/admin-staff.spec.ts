import { randomBytes } from "node:crypto";
import { expect, test, type BrowserContext } from "@playwright/test";
import { hashToken } from "../src/core/auth/tokens";
import {
  createTestSession,
  createTestStaff,
  deleteTestStaff,
  testDb,
  testOwner,
} from "../src/core/test/staff";

// FR-ADM-002: Settings → Staff, the invite email (Mailpit) and the invite link.
const MAILPIT = "http://localhost:8025/api/v1";
const BASE_URL = "http://localhost:3000";

async function signIn(context: BrowserContext, staffId: string): Promise<string> {
  const token = await createTestSession(staffId);
  await context.addCookies([
    // A Secure cookie must be added for an https URL; browsers still send it to http://localhost.
    {
      name: "__Host-ibz_admin",
      value: token,
      url: "https://localhost:3000",
      httpOnly: true,
      secure: true,
      sameSite: "Strict",
    },
  ]);
  return token;
}

/** The text of the newest email to this address, waiting for it to arrive. */
async function mailTo(to: string): Promise<string> {
  let id: string | undefined;
  await expect
    .poll(async () => {
      const res = await fetch(`${MAILPIT}/search?query=${encodeURIComponent(`to:${to}`)}`);
      id = ((await res.json()) as { messages: { ID: string }[] }).messages[0]?.ID;
      return id;
    })
    .toBeTruthy();
  const res = await fetch(`${MAILPIT}/message/${id}`);
  return ((await res.json()) as { Text: string }).Text;
}

test("FR-ADM-002 Owner invites a Store Manager, the invite email reaches Mailpit, the new person sets a password and logs in", async ({
  page,
  context,
  browser,
}, testInfo) => {
  // Only one Owner can exist (FR-ADM-004), so the Owner's part runs once, at desktop width (the admin is
  // desktop-first); the new person opens the link on a 360 px phone.
  test.skip(testInfo.project.name !== "laptop-1440", "Owner part runs once");
  const owner = await testOwner();
  test.skip(!owner, "The existing Owner has not set a password yet");
  const email = `test-${randomBytes(6).toString("hex")}@example.com`;
  const phone = await browser.newContext({
    viewport: { width: 360, height: 780 },
    hasTouch: true,
    baseURL: BASE_URL,
  });
  let ownerSession = "";

  try {
    ownerSession = await signIn(context, owner!.id);
    await page.goto("/admin");
    await page.getByRole("link", { name: "Settings · Staff" }).click();
    await expect(page).toHaveURL(/\/admin\/settings\/staff$/);
    await page.getByLabel("Name").fill("Nimal Perera");
    await page.getByLabel("Email").fill(email);
    await page.getByRole("button", { name: "Send invite" }).click();
    await expect(page.getByTestId("invite-sent")).toContainText(`Invite sent to ${email}`);
    const row = page.getByTestId("staff-row").filter({ hasText: email });
    await expect(row.getByTestId("staff-status")).toHaveText("Invited");

    const link = (await mailTo(email)).match(/http:\/\/localhost:3000\/admin\/invite\/[\w-]+/)?.[0];
    expect(link).toBeTruthy();

    const newPerson = await phone.newPage();
    await newPerson.goto(link!);
    await expect(newPerson.getByRole("heading", { name: "Set your password" })).toBeVisible();
    await expect(newPerson.getByText("Hello Nimal Perera.")).toBeVisible();
    await expect(newPerson.getByLabel("New password")).toHaveCSS("font-size", "16px");
    // FR-ADM-001: 9 characters is refused at set time.
    await newPerson.getByLabel("New password").fill("123456789");
    await newPerson.getByRole("button", { name: "Set password" }).click();
    await expect(newPerson.locator("#password-error")).toHaveText("Password must be at least 10 characters.");
    await newPerson.getByLabel("New password").fill("nimal-password-1");
    await newPerson.getByRole("button", { name: "Set password" }).click();

    await expect(newPerson).toHaveURL(/\/admin\/login\?password=set$/);
    await expect(newPerson.getByTestId("password-set")).toBeVisible();
    await newPerson.getByLabel("Email").fill(email);
    await newPerson.getByLabel("Password").fill("nimal-password-1");
    await newPerson.getByRole("button", { name: "Log in" }).click();
    await expect(newPerson).toHaveURL(/\/admin$/);
    await expect(newPerson.getByTestId("staff-identity")).toHaveText(
      "Logged in as Nimal Perera (Store Manager)",
    );
    const overflow = await newPerson.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);

    // The link works once.
    await newPerson.goto(link!);
    await expect(newPerson.getByTestId("link-problem")).toHaveText("This link has already been used.");

    await page.reload();
    await expect(row.getByTestId("staff-status")).toHaveText("Active");
  } finally {
    await phone.close();
    const invited = await testDb().staff.findMany({ where: { emailLower: email }, select: { id: true } });
    await deleteTestStaff([...invited.map((s) => s.id), ...(owner!.created ? [owner!.id] : [])]);
    if (!owner!.created && ownerSession)
      await testDb().session.updateMany({
        where: { tokenHash: hashToken(ownerSession) },
        data: { revokedAt: new Date() },
      });
  }
});

/** The text of every email to this address, newest first, once `count` have arrived. */
async function mailsTo(to: string, count: number): Promise<string[]> {
  let ids: string[] = [];
  await expect
    .poll(async () => {
      const res = await fetch(`${MAILPIT}/search?query=${encodeURIComponent(`to:${to}`)}`);
      ids = ((await res.json()) as { messages: { ID: string }[] }).messages.map((m) => m.ID);
      return ids.length;
    })
    .toBe(count);
  return Promise.all(
    ids.map(
      async (id) => ((await (await fetch(`${MAILPIT}/message/${id}`)).json()) as { Text: string }).Text,
    ),
  );
}

const INVITE_LINK = /http:\/\/localhost:3000\/admin\/invite\/[\w-]+/;

test("FR-ADM-003 Re-enable on someone who never set a password emails a fresh invite in the same action", async ({
  page,
  context,
}, testInfo) => {
  test.skip(testInfo.project.name !== "laptop-1440", "Owner part runs once");
  const owner = await testOwner();
  test.skip(!owner, "The existing Owner has not set a password yet");
  const email = `test-${randomBytes(6).toString("hex")}@example.com`;
  let ownerSession = "";

  try {
    ownerSession = await signIn(context, owner!.id);
    await page.goto("/admin/settings/staff");
    await page.getByLabel("Name").fill("Kamal Silva");
    await page.getByLabel("Email").fill(email);
    await page.getByRole("button", { name: "Send invite" }).click();
    await expect(page.getByTestId("invite-sent")).toBeVisible();
    const [firstInvite] = await mailsTo(email, 1);
    const oldLink = firstInvite.match(INVITE_LINK)?.[0];

    const row = page.getByTestId("staff-row").filter({ hasText: email });
    await row.getByRole("button", { name: "Disable: Kamal Silva" }).click();
    await expect(row.getByTestId("staff-status")).toHaveText("Disabled");

    // No "Resend invite" click: Re-enable itself sends the new invite.
    await row.getByRole("button", { name: "Re-enable: Kamal Silva" }).click();
    await expect(row.getByRole("status")).toHaveText(
      "Re-enabled. A new invite has been sent; the link works once and expires in 48 hours.",
    );
    await expect(row.getByTestId("staff-status")).toHaveText("Invited");
    const [newest] = await mailsTo(email, 2);
    const newLink = newest.match(INVITE_LINK)?.[0];
    expect(newLink).toBeTruthy();
    expect(newLink).not.toBe(oldLink);

    await page.goto(oldLink!);
    // DEC-172: the old link had time left, but a newer invite replaced it.
    await expect(page.getByTestId("link-problem")).toContainText("A newer invite was sent for this account.");
    await page.goto(newLink!);
    await expect(page.getByRole("heading", { name: "Set your password" })).toBeVisible();
    await expect(page.getByText("Hello Kamal Silva.")).toBeVisible();
  } finally {
    const invited = await testDb().staff.findMany({ where: { emailLower: email }, select: { id: true } });
    await deleteTestStaff([...invited.map((s) => s.id), ...(owner!.created ? [owner!.id] : [])]);
    if (!owner!.created && ownerSession)
      await testDb().session.updateMany({
        where: { tokenHash: hashToken(ownerSession) },
        data: { revokedAt: new Date() },
      });
  }
});

test("FR-ADM-002 a Store Manager opening the Staff page address directly is refused", async ({
  page,
  context,
}) => {
  const sm = await createTestStaff({ name: "E2E Manager" });
  try {
    await signIn(context, sm.id);
    await page.goto("/admin");
    await expect(page.getByTestId("staff-identity")).toBeVisible();
    await expect(page.getByRole("link", { name: "Settings · Staff" })).toHaveCount(0);

    await page.goto("/admin/settings/staff");
    await expect(page.getByTestId("access-refused")).toHaveText("Only the Owner can manage staff.");
    await expect(page.getByTestId("staff-row")).toHaveCount(0);
    await expect(page.getByLabel("Email")).toHaveCount(0);
  } finally {
    await deleteTestStaff([sm.id]);
  }
});

test("FR-ADM-001 Forgot password gives the same answer for any email", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(page).toHaveURL(/\/admin\/forgot-password$/);
  await page.getByLabel("Email").fill(`nobody-${randomBytes(4).toString("hex")}@example.com`);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByTestId("reset-requested")).toContainText("If this email belongs to a staff account");
});
