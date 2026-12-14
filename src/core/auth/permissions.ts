import type { Role } from "../generated/prisma/enums";

// FR-ROL-001: who may do what. The 01-scope-and-roles.md §4 matrix written once, one key per action row.
// Only Approved rows. "Send newsletters (after launch)" is Deferred (FR-MKT-010) and left out.
// Use it with requireRole(): `await requireRole("credit.void")`. Never check roles anywhere else.

const OWNER_ONLY = ["OWNER"] as const satisfies readonly Role[];
const ALL_STAFF = ["OWNER", "STORE_MANAGER"] as const satisfies readonly Role[];

export const PERMISSIONS = {
  // Products
  "products.manage": ALL_STAFF, // Create, edit, publish, hide (move to Draft) products. Never deleted (CR-016, DEC-054, DEC-178)
  "categories.manage": ALL_STAFF, // Create and rename categories (DEC-034, DEC-054)
  "fits.add": ALL_STAFF, // Add fit values (DEC-133, CR-006, DEC-156)
  // Prices
  "prices.set": ALL_STAFF, // Set prices on new products, change prices on published ones (DEC-055)
  "prices.history": OWNER_ONLY, // View price change history (FR-ADM-010, DEC-156)
  // Stock
  "stock.shopSale": ALL_STAFF, // Record shop sales, undo within 10 minutes. A Store Manager may undo only their own sale; the Owner anyone's. That rule lives in the stock helper (DEC-143, FR-INV-003)
  "stock.adjust": ALL_STAFF, // Receive stock, adjust stock with a reason (DEC-146)
  "stock.history": ALL_STAFF, // View stock history (DEC-146, FR-INV-002)
  "stock.lowThreshold": ALL_STAFF, // Change the low-stock threshold (DEC-065)
  "stock.alertCounts": ALL_STAFF, // Back-in-stock waiting counts per variant, never the emails (DEC-100, FR-MKT-005)
  // Delivery
  "delivery.manage": OWNER_ONLY, // Delivery fee categories, fees and district mapping (DEC-091)
  // Orders
  "orders.fulfil": ALL_STAFF, // View orders, mark Packed, Shipped, Delivered, replace tracking (DEC-064, DEC-148)
  "orders.cancelRequests": ALL_STAFF, // Approve or decline customer cancellation requests (DEC-058)
  "orders.cancel": ALL_STAFF, // Cancel a paid order directly, or a Shipped order as "Returned undelivered", with a reason (DEC-126, DEC-148)
  "orders.missingItem": ALL_STAFF, // Item missing, remove it, WhatsApp the customer, record the refund choice (DEC-144, DEC-151)
  "orders.couriers": ALL_STAFF, // Edit the courier list (FR-ORD-004, DEC-156)
  "orders.needsAttention": OWNER_ONLY, // Refund due, late payments, amount mismatches, chargebacks (FR-ADM-006, DEC-156)
  // Exchanges
  "exchanges.create": ALL_STAFF, // Create an exchange request from email, WhatsApp, phone or shop visit (DEC-074, DEC-136)
  "exchanges.approve": ALL_STAFF, // Approve returns and choose swap or credit (DEC-126)
  // Credit
  "credit.issue": ALL_STAFF, // Issue credit codes through a return outcome or a refund choice (DEC-126, DEC-151)
  "credit.void": OWNER_ONLY, // Void a credit code (DEC-060)
  // Money
  "money.refund": OWNER_ONLY, // Make and record a money refund (DEC-061, DEC-123, DEC-151). Store Manager is Open (OQ-052): Owner only until decided
  // Newsletter
  "subscribers.view": OWNER_ONLY, // See the subscriber list and export it as CSV (DEC-105, FR-MKT-009)
  "subscribers.unsubscribe": OWNER_ONLY, // Mark an email as unsubscribed (FR-MKT-008, DEC-156)
  // Reports
  "reports.revenue": OWNER_ONLY, // Sales and revenue figures, weekly cancellations by staff (DEC-062, DEC-067)
  // Staff
  "staff.manage": OWNER_ONLY, // Add, disable, re-enable staff, send password resets (DEC-063)
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;

/** True when the role may perform the action (01 §4). */
export function roleAllows(role: Role, permission: Permission): boolean {
  return (PERMISSIONS[permission] as readonly Role[]).includes(role);
}
