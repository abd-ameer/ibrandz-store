"use client";

import { useActionState } from "react";
import { FOOTER_MESSAGES, footerAnswerId, type FooterStatus } from "@/core/marketing/footer-messages";
import { Button } from "@/ui/button";
import { footerSignUpAction, type FooterSignUpState } from "./footer-sign-up-actions";

const FOOTER_STATUSES: FooterStatus[] = ["joined", "invalid", "limited"];

// FR-MKT-007, DES-070: one email field and a JOIN button, nothing else. Works without JavaScript: the form
// posts to the server action and the page comes back with the message. The field is not required in the
// browser, so the server's own message shows for an invalid address.
export function FooterSignUp() {
  const [state, action, pending] = useActionState<FooterSignUpState, FormData>(footerSignUpAction, {});
  const messageId = "footer-signup-message";
  return (
    <form action={action} noValidate data-testid="footer-signup" className="mt-3 max-w-md">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <label htmlFor="footer-signup-email" className="sr-only">
            Email address
          </label>
          <input
            id="footer-signup-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="Email"
            defaultValue={state.email}
            key={state.email ?? ""}
            aria-invalid={state.error ? true : undefined}
            aria-describedby={state.error || state.message ? messageId : undefined}
            className={
              "h-12 w-full rounded-sm bg-surface px-3 text-input text-ink outline-1 outline-transparent " +
              "focus:outline-black " +
              (state.error ? "outline-error" : "")
            }
          />
        </div>
        <Button type="submit" disabled={pending} className="shrink-0">
          Join
        </Button>
      </div>
      {/* The answers of a post made without JavaScript: the redirect's #fragment shows one (:target). */}
      {FOOTER_STATUSES.map((status) => (
        <p
          key={status}
          id={footerAnswerId(status)}
          role={status === "joined" ? "status" : "alert"}
          className={`mt-2 hidden text-label target:block ${status === "joined" ? "text-ink" : "text-error"}`}
        >
          {FOOTER_MESSAGES[status]}
        </p>
      ))}
      {(state.error || state.message) && (
        <p
          id={messageId}
          role={state.error ? "alert" : "status"}
          className={`mt-2 text-label ${state.error ? "text-error" : "text-ink"}`}
        >
          {state.error ?? state.message}
        </p>
      )}
    </form>
  );
}
