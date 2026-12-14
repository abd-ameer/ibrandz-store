import "server-only";
import { audit } from "../audit";
import { roleAllows } from "../auth/permissions";
import { ForbiddenError } from "../auth/require-role";
import type { SessionStaff } from "../auth/session";
import { db } from "../db";
import { COLOUR_TYPE } from "./option-types";
import { coloursWithoutPhotos } from "./photos";

// Draft and Published (FR-CAT-011). 01 §4: Owner and Store Manager ("products.manage"); the admin action
// calls requireRole() first and these check the role again. Products are never deleted (CR-016): staff
// take one off the website by moving it back to Draft, shown as Hide, after a confirm step (DEC-179).
// publishedAt is set at the first publish and never cleared, so a hidden product's SKUs stay fixed (DEC-180).

export type PublishResult = { ok: true } | { ok: false; error: string };

const NOT_FOUND = { ok: false, error: "This product was not found." } as const;

function assertProductManager(actor: SessionStaff): void {
  if (!roleAllows(actor.role, "products.manage")) throw new ForbiddenError("WRONG_ROLE", "products.manage");
}

/** "White", "White and Grey", "White, Grey and Sand". */
function nameList(names: string[]): string {
  return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

/**
 * Publishes a Draft product. Refused while any colour on the product (one with an enabled variant) has no
 * photo (FR-CAT-008); the message names each such colour. Publishing a Published product changes nothing.
 */
export async function publishProduct(actor: SessionStaff, productId: string): Promise<PublishResult> {
  assertProductManager(actor);
  return db.$transaction(async (tx) => {
    // One change of a product at a time: a photo removal or colour switch-off cannot slip in between.
    await tx.$executeRaw`SELECT 1 FROM "Product" WHERE "id" = ${productId} FOR UPDATE`;
    const product = await tx.product.findUnique({
      where: { id: productId },
      select: { status: true, publishedAt: true },
    });
    if (!product) return NOT_FOUND;
    if (product.status === "PUBLISHED") return { ok: true } as const;

    const colours = await tx.productOptionValue.findMany({
      where: {
        productOption: { productId, optionType: { key: COLOUR_TYPE } },
        variants: { some: { variant: { enabled: true } } },
      },
      select: { id: true, label: true },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }],
    });
    const photos = await tx.productPhoto.findMany({
      where: { productId },
      select: { optionValueId: true },
    });
    const missing = coloursWithoutPhotos(
      colours,
      photos.map((p) => ({ colourId: p.optionValueId })),
    );
    if (missing.length > 0) {
      const names = nameList(missing.map((c) => c.label));
      return { ok: false, error: `Add a photo of ${names} before publishing.` } as const;
    }

    const publishedAt = product.publishedAt ?? new Date();
    await tx.product.update({ where: { id: productId }, data: { status: "PUBLISHED", publishedAt } });
    await audit(tx, {
      staffId: actor.staffId,
      action: "product.publish",
      entityType: "Product",
      entityId: productId,
      before: { status: product.status },
      after: { status: "PUBLISHED" },
    });
    return { ok: true } as const;
  });
}

/** Hide: moves a Published product back to Draft. Its SKUs, stock, photos, history and publishedAt stay. */
export async function unpublishProduct(actor: SessionStaff, productId: string): Promise<PublishResult> {
  assertProductManager(actor);
  return db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT 1 FROM "Product" WHERE "id" = ${productId} FOR UPDATE`;
    const product = await tx.product.findUnique({ where: { id: productId }, select: { status: true } });
    if (!product) return NOT_FOUND;
    if (product.status === "DRAFT") return { ok: true } as const;
    await tx.product.update({ where: { id: productId }, data: { status: "DRAFT" } });
    await audit(tx, {
      staffId: actor.staffId,
      action: "product.hide",
      entityType: "Product",
      entityId: productId,
      before: { status: product.status },
      after: { status: "DRAFT" },
    });
    return { ok: true } as const;
  });
}
