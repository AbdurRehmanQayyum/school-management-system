import type { Metadata } from "next";
import { auth } from "@/lib/auth";
import { Providers } from "@/components/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "SchoolDesk — School management",
    template: "%s | SchoolDesk",
  },
  description: "A clearer, more connected workspace for your school.",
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
