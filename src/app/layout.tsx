import type { Metadata, Viewport } from "next";
import "@fontsource/heebo/400.css";
import "@fontsource/heebo/500.css";
import "@fontsource/heebo/700.css";
import "@fontsource/frank-ruhl-libre/500.css";
import "@fontsource/frank-ruhl-libre/700.css";
import "@fontsource/frank-ruhl-libre/900.css";
import "@/hub/hub.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "אינפי 2 · מרכז הקורס",
  description: "מרכז הלמידה לחשבון אינפיניטסימלי 2 (20475)",
  applicationName: "אינפי 2",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "אינפי 2", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0d0e18" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="he" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
