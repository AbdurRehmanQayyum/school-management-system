"use client";

import { Fragment } from "react";
import { useSession } from "next-auth/react";
import {
  canMarkAttendance,
  canManageSchoolWork,
  canManageParents,
} from "@/components/features/attendance/roles";
import { canManageFees } from "@/lib/fees/money";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  LayoutDashboard,
  Users,
  School,
  LibraryBig,
  GraduationCap,
  ReceiptText,
  CalendarCheck2,
  ClipboardList,
  Landmark,
  NotebookPen,
  Settings,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navigation = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Students", href: "/dashboard/students", icon: Users },
  { label: "Classes & sections", href: "/dashboard/classes", icon: School },
  { label: "Subjects", href: "/dashboard/subjects", icon: LibraryBig },
  { label: "Teachers", href: "/dashboard/teachers", icon: GraduationCap },
];
export function Sidebar({
  schoolName,
  onNavigate,
}: {
  schoolName: string;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const role = useSession().data?.user.role;
  const feesAllowed = canManageFees(role);
  const attendanceAllowed = canMarkAttendance(role);
  const item = (label: string, href: string, Icon: typeof Settings) => {
    const active =
      href === "/dashboard" ||
      href === "/dashboard/exams" ||
      href === "/dashboard/finance"
        ? pathname === href
        : pathname.startsWith(href);
    return (
      <Link
        key={href}
        href={href}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors",
          active
            ? "bg-[#315fca] text-white shadow-sm"
            : "text-slate-300 hover:bg-white/7 hover:text-white",
        )}
      >
        <Icon className="size-[19px] shrink-0" />
        {label}
      </Link>
    );
  };
  return (
    <div className="flex h-full flex-col bg-[#142642] px-4 py-7 text-white">
      <Link
        href="/dashboard"
        onClick={onNavigate}
        className="mb-9 flex items-center gap-3 px-3 text-xl font-semibold tracking-tight"
      >
        <span className="flex size-10 items-center justify-center rounded-xl bg-white/10">
          <BookOpen className="size-6" />
        </span>
        SchoolDesk
      </Link>
      <div className="mb-6 border-b border-white/10 px-3 pb-6">
        <p className="mb-2 text-xs font-medium uppercase tracking-[0.16em] text-slate-400">
          Your workspace
        </p>
        <p className="truncate text-sm font-medium" title={schoolName}>
          {schoolName}
        </p>
      </div>
      <nav
        aria-label="Main navigation"
        className="min-h-0 flex-1 space-y-1 overflow-y-auto"
      >
        {navigation.map((nav) => (
          <Fragment key={nav.href}>
            {item(nav.label, nav.href, nav.icon)}
            {nav.label === "Students" && feesAllowed && (
              <details open className="py-1">
                <summary className="flex cursor-pointer items-center gap-3 px-3 py-3 text-sm font-medium text-slate-300">
                  <ReceiptText className="size-[19px]" />
                  Fees
                </summary>
                <div className="ml-3 border-l border-white/10 pl-2">
                  {[
                    ["Fee Heads", "heads"],
                    ["Bills", "bills"],
                    ["Payments", "payments"],
                    ["Defaulters", "defaulters"],
                  ].map(([label, route]) =>
                    item(label, "/dashboard/fees/" + route, ReceiptText),
                  )}
                </div>
              </details>
            )}
            {nav.label === "Students" && attendanceAllowed && (
              <details open className="py-1">
                <summary className="flex cursor-pointer items-center gap-3 px-3 py-3 text-sm font-medium text-slate-300">
                  <CalendarCheck2 className="size-[19px]" />
                  Attendance
                </summary>
                <div className="ml-3 border-l border-white/10 pl-2">
                  {[
                    ["Mark Attendance", "mark"],
                    ["Monthly Grid", "grid"],
                    ["Absentees", "absentees"],
                    ["Low Attendance", "low"],
                  ].map(([label, route]) =>
                    item(
                      label,
                      "/dashboard/attendance/" + route,
                      CalendarCheck2,
                    ),
                  )}
                </div>
              </details>
            )}
            {nav.label === "Students" && attendanceAllowed && (
              <details open className="py-1">
                <summary className="flex cursor-pointer items-center gap-3 px-3 py-3 text-sm font-medium text-slate-300">
                  <ClipboardList className="size-[19px]" />
                  Exams
                </summary>
                <div className="ml-3 border-l border-white/10 pl-2">
                  {[
                    ["Exams", ""],
                    ["Marks Entry", "/marks"],
                    ["Report Cards", "/report-cards"],
                    ["Grading", "/grading"],
                  ].map(([label, route]) =>
                    item(label, "/dashboard/exams" + route, ClipboardList),
                  )}
                </div>
              </details>
            )}
            {nav.label === "Students" && attendanceAllowed && (
              <details open className="py-1">
                <summary className="flex cursor-pointer items-center gap-3 px-3 py-3 text-sm font-medium text-slate-300">
                  <Landmark className="size-[19px]" />
                  Finance
                </summary>
                <div className="ml-3 border-l border-white/10 pl-2">
                  {[
                    ["Summary", ""],
                    ["Expenses", "/expenses"],
                    ["Income", "/income"],
                    ["Profit & Loss", "/profit-loss"],
                  ].map(([label, route]) =>
                    item(label, "/dashboard/finance" + route, Landmark),
                  )}
                </div>
              </details>
            )}
          </Fragment>
        ))}
        {canManageSchoolWork(role) && (
          <>
            {item("Homework", "/dashboard/homework", NotebookPen)}
            {item("Announcements", "/dashboard/announcements", NotebookPen)}
          </>
        )}
        {canManageParents(role) &&
          item("Parent Accounts", "/dashboard/parents", Users)}
        <div className="my-5 border-t border-white/10" />
        {item("School settings", "/dashboard/settings", Settings)}
      </nav>
      <div className="mt-8 rounded-xl border border-white/10 bg-white/[0.035] p-4">
        <ShieldCheck className="mb-2 size-5 text-blue-200" />
        <p className="text-sm font-medium">Your school, connected.</p>
        <p className="mt-1 text-xs leading-5 text-slate-400">
          A little more clarity for the work that matters.
        </p>
      </div>
    </div>
  );
}
