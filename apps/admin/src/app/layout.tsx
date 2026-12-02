import type { Metadata, Viewport } from "next";
import { geist } from "@ibrandz/ui/font";
import "./globals.css";

// Nothing in the admin is cached (docs/tech/architecture.md §5). Applies to every admin route.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "I-BRANDZ admin", template: "%s · I-BRANDZ admin" },
  robots: { index: false, follow: false }, // FR-ADM-001
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

// Plain props type: Next's generated LayoutProps only exists after `next build`/`next dev`,
// and CI runs typecheck before build.
// No auth here on purpose: authorization is requireRole() inside each action and route (FR-ROL-001).
export default function AdminRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={geist.variable}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
