// FR-INV-006, FR-INV-002: the reasons staff may pick on Adjust stock, from the frozen StockReason enum.
// System reasons (Shop sale, holds, Exchange replacement, Order cancelled, Initial import) are never offered.
// Shop sale and Shop sale undone are staff reasons too, but only through Record shop sale (FR-INV-003).
// No server-only code: the stock page's form imports the labels.
import type { StockReason } from "../generated/prisma/enums";
import { STOCK_REASON_LABELS as L } from "./reasons";

export const ADJUST_REASONS = [
  { value: "NEW_STOCK", label: L.NEW_STOCK },
  { value: "COUNT_CORRECTION", label: L.COUNT_CORRECTION },
  { value: "DAMAGED_OR_LOST", label: L.DAMAGED_OR_LOST },
  { value: "RETURNED_TO_STOCK", label: L.RETURNED_TO_STOCK },
  { value: "OTHER", label: L.OTHER },
] as const satisfies readonly { value: StockReason; label: string }[];

export type AdjustReason = (typeof ADJUST_REASONS)[number]["value"];

export function isAdjustReason(value: string): value is AdjustReason {
  return ADJUST_REASONS.some((r) => r.value === value);
}

export function adjustReasonLabel(reason: AdjustReason): string {
  return ADJUST_REASONS.find((r) => r.value === reason)!.label;
}
