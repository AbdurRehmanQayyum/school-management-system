"use client";
import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { BookOpen } from "lucide-react";
import { InstallButton } from "@/components/pwa/InstallApp";
import { Button } from "@/components/ui/button";
import { PortalState } from "@/components/features/portal/Shared";
import { useTeacherMe } from "./data";
const links = [
  ["My Classes", ""],
  ["Attendance", "/attendance"],
  ["Marks", "/marks"],
  ["Homework", "/homework"],
  ["Announcements", "/announcements"],
];
export function TeacherShell({
  schoolName,
  mustChangePassword,
  children,
}: {
  schoolName: string;
  mustChangePassword: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname(),
    me = useTeacherMe();
  return (
    <div className="min-h-dvh min-w-0 bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-white">
              <BookOpen className="size-6" />
            </span>
            <div className="min-w-0">
              <p
                className="truncate text-sm text-muted-foreground"
                title={schoolName}
              >
                {schoolName} · Teacher workspace
              </p>
              <div className="mt-1">
                <PortalState query={me} variant="compact">
                  {(data) => (
                    <>
                      <p
                        className="truncate text-lg font-semibold"
                        title={data.teacher.name}
                      >
                        {data.teacher.name}
                      </p>
                      {data.teacher.designation && (
                        <p
                          className="truncate text-sm text-muted-foreground"
                          title={data.teacher.designation}
                        >
                          {data.teacher.designation}
                        </p>
                      )}
                    </>
                  )}
                </PortalState>
              </div>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={() => void signOut({ callbackUrl: "/login" })}
          >
            Sign out
          </Button>
        </div>
        <nav
          aria-label="Teacher navigation"
          className="shell-tabs mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 pb-4 sm:px-6"
        >
          {links.map(([label, suffix]) => (
            <Link
              key={suffix}
              href={"/teacher" + suffix}
              aria-current={
                pathname === "/teacher" + suffix ? "page" : undefined
              }
              className={
                "inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-medium " +
                (pathname === "/teacher" + suffix
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-card hover:bg-muted")
              }
            >
              {label}
            </Link>
          ))}
        </nav>
      </header>
      <main
        id="teacher-content"
        className="workspace-content mx-auto max-w-7xl px-4 py-7 sm:px-6"
      >
        {mustChangePassword && (
          <p
            role="status"
            className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
          >
            Your account uses a temporary password. Contact the school office
            for help updating it.
          </p>
        )}
        {children}
      </main>
      <footer className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 pb-7 text-xs text-muted-foreground sm:px-6">
        <span>SchoolDesk · Teacher workspace</span>
        <InstallButton />
      </footer>
    </div>
  );
}
