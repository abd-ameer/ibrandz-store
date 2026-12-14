// Test fixture: categories (FR-CAT-002). Works in Vitest and Playwright (uses testDb(), not the app's `db`).
import { randomBytes, randomInt } from "node:crypto";
import { ensureSizeLists, type SizeListName } from "../catalog/size-lists";
import { slugify } from "../catalog/slug";
import { testDb } from "./staff";

export type TestCategory = { id: string; name: string; code: string };

/** A 3-letter code no category uses yet (starts with Q, so never a launch code). */
export async function freeTestCode(): Promise<string> {
  const letter = () => String.fromCharCode(65 + randomInt(26));
  for (;;) {
    const code = `Q${letter()}${letter()}`;
    if (!(await testDb().category.findUnique({ where: { code } }))) return code;
  }
}

/** Creates a category with a unique name and code. Default size list: Tops. */
export async function createTestCategory(
  opts: { name?: string; sizeList?: SizeListName } = {},
): Promise<TestCategory> {
  const db = testDb();
  await ensureSizeLists(db);
  const name = opts.name ?? `Test category ${randomBytes(4).toString("hex")}`;
  const preset = await db.optionPreset.findUniqueOrThrow({ where: { name: opts.sizeList ?? "Tops" } });
  const category = await db.category.create({
    data: {
      name,
      nameLower: name.toLowerCase(),
      slug: `${slugify(name, "category")}-${randomBytes(3).toString("hex")}`,
      code: await freeTestCode(),
      sizePresetId: preset.id,
      position: 99,
    },
  });
  return { id: category.id, name: category.name, code: category.code };
}

/** Removes test categories and any products still in them. */
export async function deleteTestCategories(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const db = testDb();
  await db.product.deleteMany({ where: { categoryId: { in: ids } } });
  await db.category.deleteMany({ where: { id: { in: ids } } });
}
