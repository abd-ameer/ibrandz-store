// Test fixture: fits (FR-CAT-010). Works in Vitest and Playwright (uses testDb(), not the app's `db`).
import { randomBytes } from "node:crypto";
import { testDb } from "./staff";

export type TestFit = { id: string; name: string };

/** Creates a fit with a unique name. */
export async function createTestFit(opts: { name?: string } = {}): Promise<TestFit> {
  const name = opts.name ?? `Test fit ${randomBytes(4).toString("hex")}`;
  const fit = await testDb().fit.create({ data: { name, nameLower: name.toLowerCase() } });
  return { id: fit.id, name: fit.name };
}

/** Removes test fits and any products still using them. */
export async function deleteTestFits(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const db = testDb();
  await db.product.deleteMany({ where: { fitId: { in: ids } } });
  await db.fit.deleteMany({ where: { id: { in: ids } } });
}
