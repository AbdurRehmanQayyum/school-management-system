"use client";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useQueryClient } from "@tanstack/react-query";
import { BookOpen, LogOut } from "lucide-react";
import { InstallButton } from "@/components/pwa/InstallApp";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { usePortalOverview } from "./data";

const links = [
  ["Overview", ""],
  ["Bills", "/bills"],
  ["Attendance", "/attendance"],
  ["Report Cards", "/report-cards"],
  ["Homework", "/homework"],
  ["Announcements", "/announcements"],
];
export function PortalShell({
  schoolName,
  mustChangePassword,
  children,
}: {
  schoolName: string;
  mustChangePassword: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname(),
    overview = usePortalOverview(),
    client = useQueryClient(),
    [pending, setPending] = useState(false);
  const student = overview.data?.student;
  return (
    <div className="min-h-screen min-w-0 bg-background">
      <a
        href="#portal-content"
        className="sr-only fixed left-4 top-4 z-50 rounded-lg bg-card p-3 focus:not-sr-only"
      >
        Skip to content
      </a>
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-5 sm:px-6">
          <Link
            href="/portal"
            className="flex min-h-11 min-w-0 items-center gap-3"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <BookOpen className="size-6" />
            </span>
            <div className="min-w-0">
              <p className="truncate font-semibold" title={schoolName}>
                {schoolName}
              </p>
              <p className="text-xs text-muted-foreground">
                Home and school, connected.
              </p>
            </div>
          </Link>
          <Button
            variant="ghost"
            className="min-h-11 shrink-0 gap-2 px-3"
            disabled={pending}
            loading={pending}
            aria-label="Sign out of parent portal"
            onClick={async () => {
              setPending(true);
              await client.cancelQueries();
              client.clear();
              await signOut({ redirectTo: "/login" });
            }}
          >
            <LogOut className="size-4" />
            <span className="hidden sm:inline">Sign out</span>
          </Button>
        </div>
        <div className="mx-auto max-w-6xl px-4 pb-4 sm:px-6">
          {overview.isPending ? (
            <Skeleton className="h-5 max-w-60" />
          ) : overview.error ? (
            <p className="text-sm text-muted-foreground">
              Child details unavailable.{" "}
              <button
                className="min-h-11 text-primary underline"
                onClick={() => void overview.refetch()}
              >
                Try again
              </button>
            </p>
          ) : (
            student && (
              <p className="text-sm text-muted-foreground">
                <span className="font-medium text-foreground">
                  {student.name}
                </span>{" "}
                · {student.className} / {student.sectionName}
              </p>
            )
          )}
        </div>
        <nav
          aria-label="Parent portal"
          className="shell-tabs mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 pb-4 sm:px-6"
        >
          {links.map(([label, suffix]) => {
            const href = "/portal" + suffix,
              active = suffix ? pathname.startsWith(href) : pathname === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-card text-muted-foreground hover:bg-muted",
                )}
              >
                {label}
              </Link>
            );
          })}
        </nav>
      </header>
      <main
        id="portal-content"
        className="workspace-content mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-9"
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
      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 pb-7 text-xs leading-5 text-muted-foreground sm:px-6">
        <span>
          Questions about these records? Please contact your school office.
        </span>
        <InstallButton />
      </footer>
    </div>
  );
}
