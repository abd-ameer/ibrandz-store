import { describe, expect, it } from "vitest";
import { PERMISSIONS, roleAllows, type Permission } from "./permissions";

// The Owner-only rows of 01-scope-and-roles.md §4 (Store Manager = No). Money refunds are Open (OQ-052):
// Owner only until decided.
const OWNER_ONLY: Permission[] = [
  "prices.history",
  "delivery.manage",
  "orders.needsAttention",
  "credit.void",
  "money.refund",
  "subscribers.view",
  "subscribers.unsubscribe",
  "reports.revenue",
  "staff.manage",
];

describe("FR-ROL-001 permission table", () => {
  it.each(OWNER_ONLY)("FR-ROL-001: %s refuses a Store Manager and allows the Owner", (permission) => {
    expect(roleAllows("STORE_MANAGER", permission)).toBe(false);
    expect(roleAllows("OWNER", permission)).toBe(true);
  });

  it("FR-ROL-001: every other Approved row allows both roles", () => {
    const shared = (Object.keys(PERMISSIONS) as Permission[]).filter((p) => !OWNER_ONLY.includes(p));
    expect(shared).toHaveLength(17);
    for (const p of shared) expect([...PERMISSIONS[p]].sort()).toEqual(["OWNER", "STORE_MANAGER"]);
  });

  it("FR-ROL-001: the Deferred newsletter-sending row is not in the table", () => {
    expect(Object.keys(PERMISSIONS).some((k) => /newsletter|send/i.test(k))).toBe(false);
  });
});
