import "server-only";
import { env } from "../env";
import { emailLayout, escapeHtml, sendEmail } from "../email";
import type { Role } from "../generated/prisma/enums";

// Staff invite and password reset emails (FR-ADM-002, FR-ADM-001). Sent through the email adapter
// after the transaction that made the token has committed. The link carries the token; only its hash is stored.

export type StaffEmail =
  | { kind: "invite"; tokenId: string; token: string; to: string; name: string; role: Role }
  | { kind: "reset"; tokenId: string; token: string; to: string; name: string };

const BUTTON =
  "display:inline-block;background:#141414;color:#ffffff;text-decoration:none;padding:16px 24px;" +
  "font-size:12px;font-weight:500;text-transform:uppercase";

/** `lines` are plain text (escaped here). */
function body(link: string, lines: string[], action: string, after: string) {
  const html = lines.map((l) => `<p style="margin:16px 0">${escapeHtml(l)}</p>`).join("\n");
  return emailLayout({
    html: `${html}
<p style="margin:24px 0"><a href="${escapeHtml(link)}" style="${BUTTON}">${escapeHtml(action)}</a></p>
<p style="margin:16px 0;font-size:14px">Or open this link: <a href="${escapeHtml(link)}" style="color:#141414">${escapeHtml(link)}</a></p>
<p style="margin:16px 0;font-size:14px">${escapeHtml(after)}</p>`,
    text: `${lines.join("\n\n")}\n\n${action}: ${link}\n\n${after}`,
  });
}

/** Sends the invite or reset email. Never throws (the outbox keeps it for retry). */
export async function sendStaffEmail(email: StaffEmail): Promise<void> {
  const base = env().APP_URL.replace(/\/$/, "");
  const name = email.name;

  if (email.kind === "invite") {
    const link = `${base}/admin/invite/${email.token}`;
    const role = email.role === "OWNER" ? "the Owner" : "a Store Manager";
    const { html, text } = body(
      link,
      [`Hello ${name},`, `You have been added to the I-BRANDZ admin as ${role}. Set your password to start.`],
      "Set your password",
      "The link works once and expires in 48 hours. If it has expired, ask the Owner to send a new invite.",
    );
    await sendEmail({
      dedupeKey: `staff-invite:${email.tokenId}`,
      kind: "staff-invite",
      to: email.to,
      subject: "Your I-BRANDZ admin invite",
      html,
      text,
    });
    return;
  }

  const link = `${base}/admin/reset-password/${email.token}`;
  const { html, text } = body(
    link,
    [`Hello ${name},`, "Someone asked to reset the password for your I-BRANDZ admin account."],
    "Choose a new password",
    "The link works once and expires in 1 hour. If you did not ask for this, you can ignore this email.",
  );
  await sendEmail({
    dedupeKey: `staff-password-reset:${email.tokenId}`,
    kind: "staff-password-reset",
    to: email.to,
    subject: "Reset your I-BRANDZ admin password",
    html,
    text,
  });
}
