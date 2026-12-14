// Vitest does not read .env.local by itself. Load it the way prisma.config.ts does.
// Variables already set (CI) win.
import { fileURLToPath } from "node:url";
import { config } from "dotenv";

config({ path: fileURLToPath(new URL("../../../.env.local", import.meta.url)), quiet: true });
