import type { Metadata, Viewport } from "next";
import "@fontsource-variable/rubik";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "אינפי 2", template: "%s · אינפי 2" },
  description: "מרכז הלמידה לחשבון אינפיניטסימלי 2 (20475)",
  applicationName: "אינפי 2",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "אינפי 2", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eef1f8" },
    { media: "(prefers-color-scheme: dark)", color: "#090d1a" },
  ],
};

// Sets the theme before first paint: a saved choice, otherwise the system setting.
const themeScript = `try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="he" dir="rtl" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="bg-bg text-ink antialiased">{children}</body>
    </html>
  );
}
