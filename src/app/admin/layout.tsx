import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";

// Admin at /admin (CR-013). Nothing here is ever cached (docs/tech/architecture.md §5):
// - next.config sends `Cache-Control: no-store` and `X-Robots-Tag: noindex` for /admin/:path*;
// - `connection()` below makes every admin page render per request, never at build time;
// - never use "use cache" anywhere under src/app/admin.
// No auth here on purpose: every admin action and route calls requireRole() first (FR-ROL-001).

export const metadata: Metadata = {
  title: { default: "I-BRANDZ admin", template: "%s · I-BRANDZ admin" },
  robots: { index: false, follow: false }, // FR-ADM-001
};

async function RequestTime({ children }: Readonly<{ children: React.ReactNode }>) {
  await connection();
  return children;
}

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <Suspense>
      <RequestTime>{children}</RequestTime>
    </Suspense>
  );
}
