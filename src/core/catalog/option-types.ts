// FR-CAT-017: options are data. The two option types of the launch catalog. No server-only imports: the
// seed and the test fixtures use it. The "size" type is made by ensureSizeLists() in size-lists.ts.
import type { PrismaClient } from "../generated/prisma/client";

export const COLOUR_TYPE = "colour";
export const SIZE_TYPE = "size";

/** Creates the "colour" option type (position 0: before size in SKUs). Safe to run more than once. */
export async function ensureColourType(db: PrismaClient) {
  return db.optionType.upsert({
    where: { key: COLOUR_TYPE },
    update: {},
    create: { key: COLOUR_TYPE, name: "Colour", hasPhotos: true, hasSwatch: true, position: 0 },
  });
}
