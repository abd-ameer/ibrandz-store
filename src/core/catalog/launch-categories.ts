// FR-CAT-001: the three launch categories, with the DEC-173 codes. No server-only imports: used by the seed.
import type { PrismaClient } from "../generated/prisma/client";
import type { SizeListName } from "./size-lists";
import { slugify } from "./slug";

export const LAUNCH_CATEGORIES: readonly { name: string; code: string; sizeList: SizeListName }[] = [
  { name: "Shirts", code: "SHR", sizeList: "Tops" },
  { name: "T-shirts", code: "TSH", sizeList: "Tops" },
  { name: "Pants", code: "PNT", sizeList: "Waist" },
];

/**
 * Adds any launch category that is missing. Needs ensureSizeLists() first. Safe to run more than once:
 * a row whose code, name or slug is taken is skipped, so a renamed category is not added again.
 */
export async function seedLaunchCategories(db: PrismaClient): Promise<void> {
  const presets = await db.optionPreset.findMany({
    where: { name: { in: LAUNCH_CATEGORIES.map((c) => c.sizeList) } },
  });
  const presetId = new Map(presets.map((p) => [p.name, p.id]));
  await db.category.createMany({
    data: LAUNCH_CATEGORIES.map(({ name, code, sizeList }, position) => ({
      name,
      nameLower: name.toLowerCase(),
      slug: slugify(name, "category"),
      code,
      sizePresetId: presetId.get(sizeList)!,
      position,
    })),
    skipDuplicates: true,
  });
}
