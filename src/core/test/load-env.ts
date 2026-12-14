// Vitest does not read .env.local by itself. Load it the way prisma.config.ts does.
// Variables already set (CI) win.
import { fileURLToPath } from "node:url";
import { config } from "dotenv";

config({ path: fileURLToPath(new URL("../../../.env.local", import.meta.url)), quiet: true });

// NFR-STOR-001: automated tests store photos on local disk, never on a real Cloudinary account. Set here
// because env() is read once, as soon as a test imports the db client.
process.env.CLOUDINARY_URL = "";
