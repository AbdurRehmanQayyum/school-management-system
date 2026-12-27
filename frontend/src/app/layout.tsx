import type { Metadata, Viewport } from "next";
import { auth } from "@/lib/auth";
import { Providers } from "@/components/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "SchoolDesk — School management",
    template: "%s | SchoolDesk",
  },
  other: { "apple-mobile-web-app-capable": "yes" },
  manifest: "/manifest.webmanifest",
  icons: {
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  appleWebApp: {
    capable: true,
    title: "SchoolDesk",
    statusBarStyle: "default",
  },
  description: "A clearer, more connected workspace for your school.",
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#047857",
};
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  return (
    <html lang="en-PK">
      <body className="min-h-screen flex flex-col">
        <Providers session={session}>{children}</Providers>
      </body>
    </html>
  );
}
