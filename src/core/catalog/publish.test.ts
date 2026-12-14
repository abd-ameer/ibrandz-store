import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { authorize, ForbiddenError } from "../auth/require-role";
import type { SessionStaff } from "../auth/session";
import { createTestPhoto } from "../test/photo";
import { createTestProduct, deleteTestProducts } from "../test/product";
import { createTestSession, createTestStaff, deleteTestStaff, testDb } from "../test/staff";
import { listProducts } from "./products";
import { publishProduct, unpublishProduct } from "./publish";

// Draft and Published (FR-CAT-011) and the photo rule for publishing (FR-CAT-008), on the real Postgres.

const staff: string[] = [];
let actor: SessionStaff;

beforeAll(async () => {
  const { id } = await createTestStaff();
  staff.push(id);
  actor = await authorize(await createTestSession(id), "products.manage");
});

afterAll(async () => {
  await deleteTestProducts();
  await deleteTestStaff(staff);
});

const read = (id: string) =>
  testDb().product.findUniqueOrThrow({ where: { id }, select: { status: true, publishedAt: true } });

describe("FR-CAT-011 Draft and Published", () => {
  it("FR-CAT-011: publish moves Draft to Published; Hide moves it back; publishing again keeps the first publishedAt", async () => {
    const product = await createTestProduct({ colours: ["Black"] });
    await createTestPhoto({ productId: product.id });
    expect(await read(product.id)).toEqual({ status: "DRAFT", publishedAt: null });

    expect(await publishProduct(actor, product.id)).toEqual({ ok: true });
    const first = await read(product.id);
    expect(first.status).toBe("PUBLISHED");
    expect(first.publishedAt).toBeInstanceOf(Date);

    expect(await unpublishProduct(actor, product.id)).toEqual({ ok: true });
    expect(await read(product.id)).toEqual({ status: "DRAFT", publishedAt: first.publishedAt });

    expect(await publishProduct(actor, product.id)).toEqual({ ok: true });
    expect(await read(product.id)).toEqual({ status: "PUBLISHED", publishedAt: first.publishedAt });

    const audits = await testDb().auditLog.findMany({
      where: { entityType: "Product", entityId: product.id },
      orderBy: { createdAt: "asc" },
      select: { action: true, staffId: true },
    });
    expect(audits).toEqual([
      { action: "product.publish", staffId: actor.staffId },
      { action: "product.hide", staffId: actor.staffId },
      { action: "product.publish", staffId: actor.staffId },
    ]);
  });

  it("FR-CAT-011: hiding keeps the product's variants, SKUs and photos", async () => {
    const product = await createTestProduct({ sizes: ["M", "L"], colours: ["Black"] });
    await createTestPhoto({ productId: product.id });
    await publishProduct(actor, product.id);
    await unpublishProduct(actor, product.id);
    const variants = await testDb().variant.findMany({ where: { productId: product.id } });
    expect(variants.map((v) => v.sku).sort()).toEqual(product.variants.map((v) => v.sku).sort());
    expect(await testDb().productPhoto.count({ where: { productId: product.id } })).toBe(1);
  });

  it("FR-CAT-011: the product list filters Draft and Published", async () => {
    const draft = await createTestProduct();
    const published = await createTestProduct();
    await createTestPhoto({ productId: published.id });
    await publishProduct(actor, published.id);
    const ids = async (status?: "DRAFT" | "PUBLISHED") =>
      (await listProducts(actor, { status })).map((p) => p.id);
    expect(await ids("DRAFT")).toContain(draft.id);
    expect(await ids("DRAFT")).not.toContain(published.id);
    expect(await ids("PUBLISHED")).toContain(published.id);
    expect(await ids("PUBLISHED")).not.toContain(draft.id);
    expect(await ids()).toEqual(expect.arrayContaining([draft.id, published.id]));
  });

  it("FR-CAT-011: an unknown product is refused", async () => {
    expect(await publishProduct(actor, "missing")).toEqual({
      ok: false,
      error: "This product was not found.",
    });
    expect(await unpublishProduct(actor, "missing")).toEqual({
      ok: false,
      error: "This product was not found.",
    });
  });

  it("FR-CAT-011: a session without the products.manage role is refused", async () => {
    const outsider = { ...actor, role: "NOBODY" } as unknown as SessionStaff;
    await expect(publishProduct(outsider, "x")).rejects.toBeInstanceOf(ForbiddenError);
    await expect(unpublishProduct(outsider, "x")).rejects.toBeInstanceOf(ForbiddenError);
  });
});

describe("FR-CAT-008 no publish without photos", () => {
  it("FR-CAT-008: publish is refused when White has no photos and the message names White", async () => {
    const product = await createTestProduct({ colours: ["Black", "White"] });
    await createTestPhoto({ productId: product.id, colour: "Black" });
    const result = await publishProduct(actor, product.id);
    expect(result.ok).toBe(false);
    expect(result.ok ? "" : result.error).toMatch(/\bWhite\b/);
    expect(result.ok ? "" : result.error).not.toMatch(/\bBlack\b/);
    expect(await read(product.id)).toEqual({ status: "DRAFT", publishedAt: null });
  });

  it("FR-CAT-008: the message names each colour without photos", async () => {
    const product = await createTestProduct({ colours: ["Black", "White", "Grey"] });
    const result = await publishProduct(actor, product.id);
    expect(result).toEqual({ ok: false, error: "Add a photo of Black, White and Grey before publishing." });
  });

  it("FR-CAT-008: a switched-off colour doesn't count", async () => {
    const product = await createTestProduct({ colours: ["Black", "White"] });
    await createTestPhoto({ productId: product.id, colour: "Black" });
    const white = product.variants.filter((v) => v.colour === "White").map((v) => v.id);
    await testDb().variant.updateMany({ where: { id: { in: white } }, data: { enabled: false } });
    expect(await publishProduct(actor, product.id)).toEqual({ ok: true });
    expect((await read(product.id)).status).toBe("PUBLISHED");
  });
});
