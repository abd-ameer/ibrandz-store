// FR-CAT-019: the two size lists. No server-only imports: the seed, the tests and client forms use it.
import type { PrismaClient } from "../generated/prisma/client";

export const SIZE_LISTS = {
  Tops: ["XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL"],
  Waist: Array.from({ length: 11 }, (_, i) => String(28 + i)),
} as const satisfies Record<string, readonly string[]>;

export type SizeListName = keyof typeof SIZE_LISTS;

export const SIZE_LIST_NAMES = Object.keys(SIZE_LISTS) as SizeListName[];

export function isSizeListName(value: string): value is SizeListName {
  return (SIZE_LIST_NAMES as string[]).includes(value);
}

/** Creates the "size" option type and both size lists. Safe to run more than once. */
export async function ensureSizeLists(db: PrismaClient): Promise<void> {
  const size = await db.optionType.upsert({
    where: { key: "size" },
    update: {},
    create: { key: "size", name: "Size", position: 1 },
  });
  for (const name of SIZE_LIST_NAMES) {
    const preset = await db.optionPreset.upsert({
      where: { name },
      update: {},
      create: { name, optionTypeId: size.id },
    });
    for (const [position, label] of SIZE_LISTS[name].entries()) {
      await db.optionPresetValue.upsert({
        where: { presetId_label: { presetId: preset.id, label } },
        update: { position },
        create: { presetId: preset.id, label, code: label, position },
      });
    }
  }
}
