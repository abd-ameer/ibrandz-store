"use client";

import { useActionState } from "react";
import { Button } from "@/ui/button";
import { staffRowAction, type RowState } from "./actions";

type Props = {
  staffId: string;
  name: string;
  role: "OWNER" | "STORE_MANAGER";
  status: "INVITED" | "ACTIVE" | "DISABLED";
};

// FR-ADM-002/003: the buttons each status allows. The Owner cannot be disabled (FR-ADM-004).
// The server checks all of this again; the buttons only offer what makes sense.
export function StaffRowActions({ staffId, name, role, status }: Props) {
  const [state, action, pending] = useActionState<RowState, FormData>(staffRowAction, {});
  const buttons: { intent: string; label: string }[] = [];
  if (status === "INVITED") buttons.push({ intent: "resend", label: "Resend invite" });
  if (status === "ACTIVE") buttons.push({ intent: "reset", label: "Send password reset" });
  if (status !== "DISABLED" && role !== "OWNER") buttons.push({ intent: "disable", label: "Disable" });
  if (status === "DISABLED") buttons.push({ intent: "enable", label: "Re-enable" });

  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="staffId" value={staffId} />
      <div className="flex flex-wrap gap-2">
        {buttons.map((b) => (
          <Button
            key={b.intent}
            type="submit"
            name="intent"
            value={b.intent}
            variant="secondary"
            disabled={pending}
            className="h-btn-sm px-4"
            aria-label={`${b.label}: ${name}`}
          >
            {b.label}
          </Button>
        ))}
      </div>
      {state.message && (
        <p role="status" className="text-label text-success">
          {state.message}
        </p>
      )}
      {state.error && (
        <p role="alert" className="text-label text-error">
          {state.error}
        </p>
      )}
    </form>
  );
}
