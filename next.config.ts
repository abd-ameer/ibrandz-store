import type { NextConfig } from "next";

// One app: customer site, admin at /admin, PayHere notification and cron routes (CR-013, DEC-161).
const nextConfig: NextConfig = {
  // Cache Components: nothing is cached unless code opts in with "use cache".
  // Stock and price are never cached; nothing under /admin is ever cached (docs/tech/architecture.md §5).
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // NFR-PERF-003: Cloudinary resizes; Next.js must not resize the same photo again.
  images: {
    loader: "custom",
    loaderFile: "./src/core/storage/image-loader.ts",
  },
  experimental: {
    // FR-CAT-008 / DES-100: 5 MB photo upload limit (default cap is 1 MB). The extra MB is for the form data
    // around the file; the 5 MB check itself is in the storage adapter.
    serverActions: {
      bodySizeLimit: "6mb",
    },
  },
  async headers() {
    return [
      {
        // FR-ADM-001: admin hidden from search engines, never stored by browsers or proxies.
        source: "/admin/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "same-origin" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
