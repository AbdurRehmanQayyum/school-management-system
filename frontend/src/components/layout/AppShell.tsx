"use client";

import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import type { Campus } from "@/types/api";
import { CampusContext } from "@/lib/campus-context";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

export function AppShell({
  campuses,
  campusId,
  username,
  schoolName,
  children,
}: {
  campuses: Campus[];
  campusId: string;
  username: string;
  schoolName: string;
  children: ReactNode;
}) {
  const [mobile, setMobile] = useState(false);
  const pathname = usePathname();
  const section = pathname.split("/")[2] ?? "Overview";
  return (
    <CampusContext.Provider value={{ campuses, campusId }}>
      <div className="min-h-screen flex-1">
        <aside
          aria-label="School sidebar"
          className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block"
        >
          <Sidebar schoolName={schoolName} />
        </aside>
        <Sheet open={mobile} onOpenChange={setMobile}>
          <SheetContent
            side="left"
            className="w-72 border-0 bg-[#142642] p-0 text-white [&>button]:text-white"
          >
            <SheetTitle className="sr-only">School navigation</SheetTitle>
            <SheetDescription className="sr-only">
              Navigate your school workspace
            </SheetDescription>
            <Sidebar
              schoolName={schoolName}
              onNavigate={() => setMobile(false)}
            />
          </SheetContent>
        </Sheet>
        <div className="min-w-0 lg:ml-64">
          <Topbar username={username} onMenu={() => setMobile(true)} />
          <main
            key={campusId}
            id="main-content"
            className="page-enter mx-auto max-w-[1500px] px-4 pb-12 pt-7 sm:px-8"
          >
            <p className="mb-7 flex items-center gap-2 text-sm text-muted-foreground">
              <span>Workspace</span>
              <span className="text-slate-300">/</span>
              <span className="capitalize text-foreground">{section}</span>
            </p>
            {children}
          </main>
        </div>
      </div>
    </CampusContext.Provider>
  );
}
