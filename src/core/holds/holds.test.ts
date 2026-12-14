// FR-PAY-006, FR-INV-001: stock holds on the real Postgres from docker compose (never mocks).
import { afterAll, describe, expect, it } from "vitest";
import { POST } from "@/app/api/cron/release-holds/route";
import { db } from "../db";
import { env } from "../env";
import { applyStockMovement, InsufficientStockError } from "../stock/apply-stock-movement";
import { createTestOrder, deleteTestOrders } from "../test/order";
import { testDb } from "../test/staff";
import { createTestVariant, deleteTestVariants, type TestVariant } from "../test/variant";
import { convertHolds, createHolds, HOLD_MINUTES, releaseExpiredHolds, releaseHolds, type HoldLine } from "./index";

const variants: TestVariant[] = [];
const orderIds: string[] = [];
afterAll(async () => {
  await deleteTestOrders(orderIds);
  await deleteTestVariants(variants);
  await db.$disconnect();
});

const TX = { maxWait: 20_000, timeout: 20_000 };
const MINUTE = 60_000;

async function variant(stock: number) {
  const v = await createTestVariant({ stock });
  variants.push(v);
  return v;
}

async function order(createdAt?: Date) {
  const o = await createTestOrder({ createdAt });
  orderIds.push(o.id);
  return o;
}

const hold = (orderId: string, lines: HoldLine[]) =>
  testDb().$transaction((tx) => createHolds(tx, orderId, lines), TX);
const release = (orderId: string) => testDb().$transaction((tx) => releaseHolds(tx, orderId), TX);
const convert = (orderId: string) => testDb().$transaction((tx) => convertHolds(tx, orderId), TX);

async function stockOf(variantId: string) {
  return (await testDb().variant.findUniqueOrThrow({ where: { id: variantId } })).stock;
}

const holdsOf = (orderId: string) => testDb().hold.findMany({ where: { orderId } });
const movementsOf = (variantId: string, reason: "ORDER_HOLD" | "HOLD_RELEASED") =>
  testDb().stockMovement.findMany({ where: { variantId, reason } });

/** Waits until at least `n` database sessions are blocked on a row lock (so a race is really happening). */
async function waitForLockWaiters(n: number) {
  for (let i = 0; i < 200; i++) {
    const [{ waiting }] = await testDb().$queryRaw<{ waiting: number }[]>`
      SELECT count(*)::int AS waiting FROM pg_stat_activity
      WHERE datname = current_database() AND wait_event_type = 'Lock'`;
    if (waiting >= n) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error(`Fewer than ${n} sessions ever waited on a lock`);
}

const cron = () =>
  POST(
    new Request("http://localhost:3000/api/cron/release-holds", {
      method: "POST",
      headers: { authorization: `Bearer ${env().CRON_SECRET}` },
    }),
  );

describe("FR-INV-001 holds never oversell", () => {
  it("FR-INV-001: two orders holding the last Black / M at the same moment: one gets the hold, the other is refused, stock ends at 0", async () => {
    const blackM = await variant(1);
    const [a, b] = await Promise.all([order(), order()]);
    const results = await Promise.allSettled([
      hold(a.id, [{ variantId: blackM.id, quantity: 1 }]),
      hold(b.id, [{ variantId: blackM.id, quantity: 1 }]),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const refused = results.find((r) => r.status === "rejected");
    expect(refused?.status === "rejected" && refused.reason).toBeInstanceOf(InsufficientStockError);
    expect(await stockOf(blackM.id)).toBe(0);
    const held = await testDb().hold.findMany({ where: { orderId: { in: [a.id, b.id] } } });
    expect(held).toHaveLength(1);
    expect(await movementsOf(blackM.id, "ORDER_HOLD")).toHaveLength(1);
  });
});

describe("FR-PAY-006 stock held while paying", () => {
  it("FR-PAY-006: a held unit is not available (stock reflects the hold)", async () => {
    const blackM = await variant(1);
    const o = await order();
    const { expiresAt, holdIds } = await hold(o.id, [{ variantId: blackM.id, quantity: 1 }]);

    expect(await stockOf(blackM.id)).toBe(0);
    expect(expiresAt.getTime()).toBe(o.createdAt.getTime() + HOLD_MINUTES * MINUTE);
    const [h] = await holdsOf(o.id);
    expect(h).toMatchObject({ id: holdIds[0], status: "HELD", quantity: 1, expiresAt });
    const [m] = await movementsOf(blackM.id, "ORDER_HOLD");
    expect(m).toMatchObject({ change: -1, orderId: o.id, holdId: h.id, staffId: null });
    // Another shopper (or the shop) cannot take it.
    await expect(
      testDb().$transaction((tx) =>
        applyStockMovement(tx, { variantId: blackM.id, change: -1, reason: "SHOP_SALE", staffId: null }),
      ),
    ).rejects.toBeInstanceOf(InsufficientStockError);
  });

  it("FR-PAY-006: holds are all or nothing: one short line holds nothing", async () => {
    const plenty = await variant(5);
    const short = await variant(1);
    const o = await order();
    await expect(
      hold(o.id, [
        { variantId: plenty.id, quantity: 2 },
        { variantId: short.id, quantity: 2 },
      ]),
    ).rejects.toBeInstanceOf(InsufficientStockError);
    expect(await stockOf(plenty.id)).toBe(5);
    expect(await stockOf(short.id)).toBe(1);
    expect(await holdsOf(o.id)).toHaveLength(0);
  });

  it("FR-PAY-006: a release gives the stock back once; a second release changes nothing", async () => {
    const v = await variant(3);
    const o = await order();
    await hold(o.id, [{ variantId: v.id, quantity: 2 }]);
    expect(await stockOf(v.id)).toBe(1);

    expect(await release(o.id)).toBe(1);
    expect(await stockOf(v.id)).toBe(3);
    expect(await release(o.id)).toBe(0);
    expect(await stockOf(v.id)).toBe(3);
    const [h] = await holdsOf(o.id);
    expect(h.status).toBe("RELEASED");
    expect(h.settledAt).not.toBeNull();
    const [m, ...more] = await movementsOf(v.id, "HOLD_RELEASED");
    expect(more).toHaveLength(0);
    expect(m).toMatchObject({ change: 2, orderId: o.id, holdId: h.id, staffId: null });
  });

  it("FR-PAY-006: convert keeps the stock taken; a release after convert changes nothing", async () => {
    const v = await variant(2);
    const o = await order();
    await hold(o.id, [{ variantId: v.id, quantity: 1 }]);
    expect(await convert(o.id)).toBe(1);
    expect(await stockOf(v.id)).toBe(1);
    expect(await convert(o.id)).toBe(0);
    expect(await release(o.id)).toBe(0);
    expect(await stockOf(v.id)).toBe(1);
    expect((await holdsOf(o.id))[0].status).toBe("CONVERTED");
    expect(await movementsOf(v.id, "HOLD_RELEASED")).toHaveLength(0);
  });

  it("FR-PAY-006: a released hold cannot be converted", async () => {
    const v = await variant(1);
    const o = await order();
    await hold(o.id, [{ variantId: v.id, quantity: 1 }]);
    await release(o.id);
    expect(await convert(o.id)).toBe(0);
    expect((await holdsOf(o.id))[0].status).toBe("RELEASED");
    expect(await stockOf(v.id)).toBe(1);
  });

  it("FR-PAY-006: a hold is released 10 minutes after the order was created, not before", async () => {
    const v = await variant(1);
    const o = await order();
    await hold(o.id, [{ variantId: v.id, quantity: 1 }]);
    const due = o.createdAt.getTime() + HOLD_MINUTES * MINUTE;

    await releaseExpiredHolds(new Date(due - 1000));
    expect(await stockOf(v.id)).toBe(0);
    await releaseExpiredHolds(new Date(due));
    expect(await stockOf(v.id)).toBe(1);
    expect((await holdsOf(o.id))[0].status).toBe("RELEASED");
  });

  it("FR-PAY-006: 10 minutes after the order was created, the release-holds route releases the hold and the stock is back", async () => {
    const expiredVariant = await variant(1);
    const liveVariant = await variant(1);
    const expired = await order(new Date(Date.now() - (HOLD_MINUTES + 1) * MINUTE));
    const live = await order();
    await hold(expired.id, [{ variantId: expiredVariant.id, quantity: 1 }]);
    await hold(live.id, [{ variantId: liveVariant.id, quantity: 1 }]);
    expect(await stockOf(expiredVariant.id)).toBe(0);

    const res = await cron();
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ holds: expect.any(Number), orders: expect.any(Number) });
    expect(await stockOf(expiredVariant.id)).toBe(1);
    expect((await holdsOf(expired.id))[0].status).toBe("RELEASED");
    // A hold still inside its 10 minutes stays.
    expect(await stockOf(liveVariant.id)).toBe(0);
    expect((await holdsOf(live.id))[0].status).toBe("HELD");
  });

  it("FR-PAY-006: the release-holds route refuses a call without the cron secret", async () => {
    const res = await POST(new Request("http://localhost:3000/api/cron/release-holds", { method: "POST" }));
    expect(res.status).toBe(401);
  });

  it("FR-PAY-006: two concurrent releaseExpiredHolds() runs add the stock back once; a converted hold is never released", async () => {
    const v = await variant(4);
    const longAgo = new Date(Date.now() - (HOLD_MINUTES + 5) * MINUTE);
    const unpaid = await order(longAgo);
    const paid = await order(longAgo);
    await hold(unpaid.id, [{ variantId: v.id, quantity: 2 }]);
    await hold(paid.id, [{ variantId: v.id, quantity: 1 }]);
    await convert(paid.id);
    expect(await stockOf(v.id)).toBe(1);

    // Make the race certain: a third transaction locks the hold row, both cron runs find the order and then
    // wait on that lock, and only then is it let go. The second run must see the hold already RELEASED.
    const [unpaidHold] = await holdsOf(unpaid.id);
    let unlock!: () => void;
    const unlocked = new Promise<void>((resolve) => (unlock = resolve));
    let locked!: () => void;
    const isLocked = new Promise<void>((resolve) => (locked = resolve));
    const blocker = testDb().$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Hold" WHERE "id" = ${unpaidHold.id} FOR UPDATE`;
      locked();
      await unlocked;
    }, TX);
    await isLocked;

    const now = new Date();
    const runs = Promise.all([releaseExpiredHolds(now), releaseExpiredHolds(now)]);
    await waitForLockWaiters(2);
    unlock();
    await blocker;
    const results = await runs;

    expect(results.reduce((sum, r) => sum + r.holds, 0)).toBe(1);
    expect(await stockOf(v.id)).toBe(3);
    const released = await movementsOf(v.id, "HOLD_RELEASED");
    expect(released).toHaveLength(1);
    expect(released[0]).toMatchObject({ change: 2, orderId: unpaid.id });
    expect((await holdsOf(unpaid.id))[0].status).toBe("RELEASED");
    expect((await holdsOf(paid.id))[0].status).toBe("CONVERTED");
  });
});
