// FR-INV-002: the label of every stock movement reason, as the spec's reason table names it.
// No server-only code: pages and forms import the labels.
import type { StockReason } from "../generated/prisma/enums";

export const STOCK_REASON_LABELS: Record<StockReason, string> = {
  SHOP_SALE: "Shop sale",
  SHOP_SALE_UNDONE: "Shop sale undone",
  NEW_STOCK: "New stock arrived",
  COUNT_CORRECTION: "Stock count correction",
  DAMAGED_OR_LOST: "Damaged or lost",
  RETURNED_TO_STOCK: "Returned item back in stock",
  EXCHANGE_REPLACEMENT: "Exchange replacement",
  ORDER_HOLD: "Online order (hold)",
  HOLD_RELEASED: "Hold released (payment failed or expired)",
  ORDER_CANCELLED: "Order cancelled before shipping",
  INITIAL_IMPORT: "Initial import",
  OTHER: "Other",
};

/** Every reason with its label, in the spec's table order: the stock history page's reason filter. */
export const STOCK_REASONS = (Object.keys(STOCK_REASON_LABELS) as StockReason[]).map((value) => ({
  value,
  label: STOCK_REASON_LABELS[value],
}));

export function isStockReason(value: string): value is StockReason {
  return Object.hasOwn(STOCK_REASON_LABELS, value);
}
