"use server";

import { headers } from "next/headers";
import { ALERT_MESSAGES, alertSavedMessage } from "@/core/marketing/alert-messages";
import { createAlert } from "@/core/marketing/alerts";
import { visitorIp } from "../../../_components/visitor-ip";

// FR-MKT-001. Thin: the rules (email check, variant check, limit, consent record) live in src/core/marketing.
export type NotifyMeState = { message?: string; error?: string; email?: string; joinNewsletter?: boolean };

export async function notifyMeAction(_prev: NotifyMeState, formData: FormData): Promise<NotifyMeState> {
  const email = String(formData.get("email") ?? "").trim();
  const joinNewsletter = formData.get("joinNewsletter") === "on";
  const variantId = String(formData.get("variantId") ?? "");
  const result = await createAlert({ email, variantId, joinNewsletter, ip: visitorIp(await headers()) });
  if (result.ok) return { message: alertSavedMessage(result.label) };
  return { error: ALERT_MESSAGES[result.reason], email, joinNewsletter };
}
