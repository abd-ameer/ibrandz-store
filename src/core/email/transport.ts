import "server-only";
import nodemailer from "nodemailer";
import { env } from "../env";

export type OutgoingEmail = { to: string; subject: string; html: string; text: string };

/** The one seam to the mail service. SMTP for now; a real service is not chosen yet (OQ-043). */
export interface EmailTransport {
  send(mail: OutgoingEmail): Promise<void>;
}

/** SMTP from env() (Mailpit locally). Timeouts are short so a dead server can't hold a request. */
export function smtpTransport(): EmailTransport {
  return {
    async send(mail) {
      const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, EMAIL_FROM } = env();
      const smtp = nodemailer.createTransport({
        host: SMTP_HOST,
        port: SMTP_PORT,
        secure: SMTP_PORT === 465,
        auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASSWORD } : undefined,
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 20_000,
      });
      await smtp.sendMail({ from: EMAIL_FROM, ...mail });
    },
  };
}
