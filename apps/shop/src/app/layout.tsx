import type { Metadata, Viewport } from "next";
import { geist } from "@ibrandz/ui/font";
import "./globals.css";

export const metadata: Metadata = {
  title: "I-BRANDZ",
  description: "Men's clothing from Colombo. Island-wide delivery in Sri Lanka.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

// Plain props type: Next's generated LayoutProps only exists after `next build`/`next dev`,
// and CI runs typecheck before build.
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={geist.variable}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
