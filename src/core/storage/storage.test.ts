import { randomUUID } from "node:crypto";
import { readdir, rm } from "node:fs/promises";
import path from "node:path";
import { v2 as cloudinary } from "cloudinary";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/uploads/[...key]/route";
import { parseEnv } from "../env";
import imageLoader from "./image-loader";
import { createStorage, MAX_UPLOAD_BYTES, storage, StorageError } from "./index";

// No network: Cloudinary calls are replaced, and URL building is pure.
const FOLDER = `test-${randomUUID()}`;
const FOLDER_PATH = path.join(process.cwd(), "uploads", FOLDER);
const CLOUDINARY = { CLOUDINARY_URL: "cloudinary://key:secret@demo", CLOUDINARY_FOLDER: "ibrandz/dev" };

// 1x1 PNG
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);
const tooBig = Buffer.concat([PNG, Buffer.alloc(MAX_UPLOAD_BYTES)]);

/** A JPEG header, 300 wide and 200 high, with an EXIF orientation. */
function jpeg(orientation: number) {
  const exif = Buffer.from([
    0xff,
    0xe1,
    0x00,
    0x22,
    ...Buffer.from("Exif\0\0MM"),
    0x00,
    0x2a,
    0x00,
    0x00,
    0x00,
    0x08,
    0x00,
    0x01,
    0x01,
    0x12,
    0x00,
    0x03,
    0x00,
    0x00,
    0x00,
    0x01,
    0x00,
    orientation,
    0x00,
    0x00,
    0x00,
    0x00,
    0x00,
    0x00,
  ]);
  const frame = Buffer.from([0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0xc8, 0x01, 0x2c, 0x01, 0x01, 0x11, 0x00]);
  return Buffer.concat([Buffer.from([0xff, 0xd8]), exif, frame, Buffer.from([0xff, 0xd9])]);
}

beforeAll(() => {
  // storage() must use local disk here even if .env.local has real credentials.
  vi.stubEnv("CLOUDINARY_URL", "");
  vi.stubEnv("CLOUDINARY_FOLDER", FOLDER);
});
afterEach(() => void vi.restoreAllMocks());
afterAll(async () => {
  vi.unstubAllEnvs();
  await rm(FOLDER_PATH, { recursive: true, force: true });
});

const serve = (url: string) =>
  GET(new Request(`http://localhost:3000${url}`), {
    params: Promise.resolve({ key: url.replace("/api/uploads/", "").split("/") }),
  });

function fakeUpload() {
  return vi
    .spyOn(cloudinary.uploader, "upload_stream")
    .mockImplementation(((
      options: { public_id: string },
      callback: (error: undefined, response: { public_id: string }) => void,
    ) => ({ end: () => callback(undefined, { public_id: options.public_id }) })) as never);
}

describe("NFR-STOR-001 photo storage", () => {
  it("NFR-STOR-001 picks local disk without CLOUDINARY_URL and Cloudinary with it", () => {
    const local = createStorage({ CLOUDINARY_URL: undefined, CLOUDINARY_FOLDER: "ibrandz/dev" });
    expect(local.url("ibrandz/dev/a.jpg")).toBe("/api/uploads/ibrandz/dev/a.jpg");
    expect(createStorage(CLOUDINARY).url("ibrandz/dev/a")).toContain("https://res.cloudinary.com/demo/");
  });

  it("NFR-STOR-001 checks the Cloudinary settings at start-up and defaults the folder", () => {
    const base = {
      APP_URL: "http://localhost:3000",
      DATABASE_URL: "postgresql://x",
      PAYHERE_MODE: "sandbox",
      PAYHERE_MERCHANT_ID: "1",
      PAYHERE_MERCHANT_SECRET: "s",
      SMTP_HOST: "localhost",
      SMTP_PORT: "1025",
      EMAIL_FROM: "a@example.com",
      CRON_SECRET: "c",
    };
    expect(parseEnv(base).CLOUDINARY_FOLDER).toBe("ibrandz/dev");
    expect(parseEnv({ ...base, CLOUDINARY_FOLDER: "" }).CLOUDINARY_FOLDER).toBe("ibrandz/dev");
    expect(() => parseEnv({ ...base, CLOUDINARY_URL: "https://demo" })).toThrow(/CLOUDINARY_URL/);
    expect(() => parseEnv({ ...base, CLOUDINARY_FOLDER: "../live" })).toThrow(/CLOUDINARY_FOLDER/);
  });

  it("NFR-STOR-001 local disk serves the same bytes and content type, and delete removes it", async () => {
    const photo = await storage().put("shirt.png", PNG, "image/png");
    expect(photo).toEqual({ key: expect.stringMatching(`^${FOLDER}/shirt-.+\\.png$`), width: 1, height: 1 });

    const response = await serve(storage().url(photo.key));
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("image/png");
    expect(Buffer.from(await response.arrayBuffer())).toEqual(PNG);

    await storage().delete(photo.key);
    expect((await serve(storage().url(photo.key))).status).toBe(404);
    await expect(storage().delete(photo.key)).resolves.toBeUndefined();
  });

  it("NFR-STOR-001 refuses a key with .. or an absolute path", async () => {
    for (const key of ["../secret.png", `${FOLDER}/../../.env.example`, "/etc/passwd", "a\\..\\b", "a//b"]) {
      expect(() => storage().url(key)).toThrow(StorageError);
      expect(() => createStorage(CLOUDINARY).url(key)).toThrow(StorageError);
      await expect(storage().put(key, PNG, "image/png")).rejects.toThrow(StorageError);
      await expect(storage().delete(key)).rejects.toThrow(StorageError);
      expect((await serve(`/api/uploads/${key}`)).status).toBe(404);
    }
  });

  it("NFR-STOR-001 refuses a file over 5 MB before any upload", async () => {
    const upload = fakeUpload();
    await expect(createStorage(CLOUDINARY).put("big.png", tooBig, "image/png")).rejects.toThrow(
      "bigger than 5 MB",
    );
    expect(upload).not.toHaveBeenCalled();

    const before = await readdir(FOLDER_PATH).catch(() => []);
    await expect(storage().put("big.png", tooBig, "image/png")).rejects.toThrow("bigger than 5 MB");
    expect(await readdir(FOLDER_PATH).catch(() => [])).toEqual(before);
  });

  it("NFR-STOR-001 refuses anything that is not the JPG, PNG or WEBP it claims to be", async () => {
    await expect(storage().put("a.png", Buffer.from("<script>"), "image/png")).rejects.toThrow(
      "JPG, PNG or WEBP",
    );
    await expect(storage().put("a.jpg", PNG, "image/jpeg")).rejects.toThrow("JPG, PNG or WEBP");
    await expect(storage().put("a.svg", PNG, "image/svg+xml")).rejects.toThrow("JPG, PNG or WEBP");
  });

  it("NFR-STOR-001 uploads under the folder and returns the public ID and size", async () => {
    const upload = fakeUpload();
    const photo = await createStorage(CLOUDINARY).put("products/p1/shirt.png", PNG, "image/png");
    expect(photo).toEqual({
      key: expect.stringMatching(/^ibrandz\/dev\/products\/p1\/shirt-[0-9a-f-]+$/),
      width: 1,
      height: 1,
    });
    expect(upload.mock.calls[0][0]).toMatchObject({
      public_id: photo.key,
      asset_folder: "ibrandz/dev/products/p1",
    });
  });

  it("NFR-STOR-001 deletes from Cloudinary, and reports a failed delete", async () => {
    const destroy = vi.spyOn(cloudinary.uploader, "destroy").mockResolvedValue({ result: "ok" });
    await createStorage(CLOUDINARY).delete("ibrandz/dev/a");
    expect(destroy).toHaveBeenCalledWith("ibrandz/dev/a", expect.objectContaining({ invalidate: true }));

    destroy.mockResolvedValue({ result: "error" });
    await expect(createStorage(CLOUDINARY).delete("ibrandz/dev/a")).rejects.toThrow(StorageError);
  });
});

describe("NFR-PERF-003 photo sizes", () => {
  it("NFR-PERF-003 stores the size as shown on screen, so phone portraits reserve the right space", async () => {
    await expect(storage().put("a.jpg", jpeg(1), "image/jpeg")).resolves.toMatchObject({
      width: 300,
      height: 200,
    });
    await expect(storage().put("a.jpg", jpeg(6), "image/jpeg")).resolves.toMatchObject({
      width: 200,
      height: 300,
    });
  });

  it("NFR-PERF-003 a sized Cloudinary URL asks for auto format, auto quality and that width, never upscaled", () => {
    expect(createStorage(CLOUDINARY).url("ibrandz/dev/shirt-1", { width: 400 })).toBe(
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_limit,w_400/v1/ibrandz/dev/shirt-1",
    );
  });

  it("NFR-PERF-003 the next/image loader returns the Cloudinary URL at the width asked for", () => {
    const cloud = createStorage(CLOUDINARY);
    const sized = "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_limit,w_828/v1/ibrandz/dev/a";
    expect(imageLoader({ src: cloud.url("ibrandz/dev/a"), width: 828 })).toBe(sized);
    expect(imageLoader({ src: cloud.url("ibrandz/dev/a", { width: 400 }), width: 828 })).toBe(sized);
    expect(imageLoader({ src: "/api/uploads/ibrandz/dev/a.jpg", width: 828 })).toBe(
      "/api/uploads/ibrandz/dev/a.jpg?w=828",
    );
  });
});
