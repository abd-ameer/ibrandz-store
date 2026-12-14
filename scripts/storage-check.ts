// Hand check of the storage adapter against your own Cloudinary account (NFR-STOR-001). Uses .env.local.
//   npx tsx --conditions=react-server scripts/storage-check.ts <photo.jpg>
//   npx tsx --conditions=react-server scripts/storage-check.ts delete <key>
import { readFile } from "node:fs/promises";
import path from "node:path";
import { config } from "dotenv";
import { storage } from "../src/core/storage";

config({ path: ".env.local", quiet: true });

const [first, second] = process.argv.slice(2);
if (!first) throw new Error("Give a photo file, or: delete <key>");

if (first === "delete") {
  await storage().delete(second);
  console.log(`Deleted ${second}`);
} else {
  const types: Record<string, string> = { ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };
  const extension = path.extname(first).toLowerCase().replace(".jpeg", ".jpg");
  const name = path
    .basename(first, path.extname(first))
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-/, "");
  const photo = await storage().put(name || "photo", await readFile(first), types[extension] ?? "");
  console.log(photo);
  console.log("original size:", storage().url(photo.key));
  console.log("400 wide:     ", storage().url(photo.key, { width: 400 }));
  console.log("1600 wide:    ", storage().url(photo.key, { width: 1600 }));
}
