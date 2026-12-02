import path from "node:path";
import { loadEnvConfig } from "@next/env";
import type { NextConfig } from "next";

// One .env.local for the whole repo, at the root (CI sets real environment variables instead).
const repoRoot = path.resolve(__dirname, "../..");
loadEnvConfig(repoRoot);

const nextConfig: NextConfig = {
  // Shared workspace packages are TypeScript source; Next compiles them.
  transpilePackages: ["@ibrandz/core", "@ibrandz/ui"],
  // Cache Components: nothing is cached unless code opts in with "use cache".
  // Stock and price are never read inside "use cache" (docs/tech/architecture.md §6).
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    root: repoRoot,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
