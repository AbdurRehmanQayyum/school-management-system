"use client";

import { useState, type ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { SessionProvider } from "next-auth/react";
import type { Session } from "next-auth";
import { InstallProvider } from "@/components/pwa/InstallApp";
import { Toaster } from "@/components/ui/sonner";
import { makeQueryClient } from "@/lib/queries";

export function Providers({
  children,
  session,
}: {
  children: ReactNode;
  session: Session | null;
}) {
  return (
    <SessionProvider session={session}>
      <InstallProvider>
        <QueryProvider key={session?.user.id ?? "public"}>
          {children}
        </QueryProvider>
      </InstallProvider>
    </SessionProvider>
  );
}
function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(makeQueryClient);
  return (
    <QueryClientProvider client={client}>
      {children}
      <Toaster richColors theme="light" position="bottom-right" closeButton />
    </QueryClientProvider>
  );
}
