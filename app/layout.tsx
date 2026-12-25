import type { Metadata, Viewport } from "next";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import "./globals.css";

const siteUrl = "https://giftmate.myng.net";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "GiftMate — Find your GiftMate.",
    template: "%s | GiftMate",
  },
  description: "Find your GiftMate. Gift someone. Feel loved. Create or join a thoughtful gift exchange with your community.",
  applicationName: "GiftMate",
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: "GiftMate",
    title: "GiftMate — Find Your GiftMate.",
    description: "Find your GiftMate. Gift someone. Feel loved.",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "GiftMate - Find Your GiftMate." }],
  },
  twitter: {
    card: "summary_large_image",
    title: "GiftMate — Find Your GiftMate.",
    description: "Find your GiftMate. Gift someone. Feel loved.",
    images: ["/og-image.png"],
  },
  icons: {
    icon: [{ url: "/favicon.ico" }, { url: "/icon.png", sizes: "512x512", type: "image/png" }],
    apple: "/icon.png",
  },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#FFF5F7",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-rose-pale font-body antialiased">
        <SiteHeader />
        <main className="min-h-[65vh]">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
