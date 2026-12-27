"use client";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div key={pathname} data-page-transition className="page-enter min-w-0">
      {children}
    </div>
  );
}
