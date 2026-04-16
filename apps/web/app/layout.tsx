import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppBootstrapProvider } from "@/providers/AppBootstrapProvider";
import { QueryProvider } from "@/providers/QueryProvider";
import { AppShell } from "@/widgets/app-shell/AppShell";

export const metadata: Metadata = {
  title: "Inquiry Ops",
  description: "내부 운영용 고객 문의 관리 웹앱",
  applicationName: "Inquiry Ops",
  manifest: "/manifest.webmanifest",
  other: {
    "apple-mobile-web-app-capable": "yes",
    "mobile-web-app-capable": "yes",
    "apple-mobile-web-app-status-bar-style": "black-translucent",
  },
  appleWebApp: {
    capable: true,
    title: "Inquiry Ops",
    statusBarStyle: "black-translucent",
  },
  icons: {
    apple: "/apple-touch-icon.png",
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#2563eb",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body>
        <QueryProvider>
          <AppBootstrapProvider>
            <AppShell>{children}</AppShell>
          </AppBootstrapProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
