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
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { NavTooltip } from "@/components/ui/tooltip";
import { InstallButton } from "@/components/pwa/InstallApp";
const navigation = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Students", href: "/dashboard/students", icon: Users },
  { label: "Classes & sections", href: "/dashboard/classes", icon: School },
  { label: "Subjects", href: "/dashboard/subjects", icon: LibraryBig },
  { label: "Teachers", href: "/dashboard/teachers", icon: GraduationCap },
];
export function Sidebar({
  schoolName,
  schoolCode = "",
  onNavigate,
  collapsed = false,
  onCollapse,
}: {
  schoolName: string;
  schoolCode?: string;
  onNavigate?: () => void;
  collapsed?: boolean;
  onCollapse?: () => void;
}) {
  const pathname = usePathname(),
    role = useSession().data?.user.role,
    feesAllowed = canManageFees(role),
    attendanceAllowed = canMarkAttendance(role);
  const item = (label: string, href: string, Icon: typeof Settings) => {
    const active =
      href === "/dashboard" ||
      href === "/dashboard/exams" ||
      href === "/dashboard/finance"
        ? pathname === href
        : pathname.startsWith(href);
    return (
      <NavTooltip key={href} label={label} enabled={collapsed}>
        <Link
          href={href}
          onClick={onNavigate}
          aria-label={label}
          title={collapsed ? label : undefined}
          aria-current={active ? "page" : undefined}
          className={cn(
            "nav-item relative flex min-h-11 items-center gap-3 rounded-lg px-3 py-3 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring",
            collapsed && "justify-center px-2",
            active
              ? "bg-secondary font-semibold text-primary before:absolute before:inset-y-3 before:left-0 before:w-[3px] before:rounded-full before:bg-primary"
              : "font-medium text-slate-600 hover:bg-muted hover:text-foreground",
          )}
        >
          <Icon className="size-[19px] shrink-0" />
          <span className={collapsed ? "sr-only" : "min-w-0 truncate"}>
            {label}
          </span>
        </Link>
      </NavTooltip>
    );
  };
  const group = (
    label: string,
    Icon: typeof Settings,
    links: string[][],
    base: string,
  ) =>
    collapsed ? (
      <div className="border-y border-border/60 py-1">
        {links.map(([text, route]) => item(text, base + route, Icon))}
      </div>
    ) : (
      <details open className="py-2">
        <summary className="flex min-h-11 cursor-pointer items-center gap-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          <Icon className="size-4" />
          {label}
        </summary>
        <div className="ml-2 space-y-1 border-l border-border pl-2">
          {links.map(([text, route]) => item(text, base + route, Icon))}
        </div>
      </details>
    );
  return (
    <div
      data-school-sidebar
      data-collapsed={collapsed}
      className="flex h-dvh min-h-0 flex-col border-r bg-card text-foreground"
    >
      <div className={cn("shrink-0 border-b px-5 py-5", collapsed && "px-3")}>
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/dashboard"
            onClick={onNavigate}
            aria-label="SchoolDesk home"
            className="flex min-h-11 min-w-0 items-center gap-3"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white">
              <BookOpen className="size-6" />
            </span>
            {!collapsed && (
              <span className="text-lg font-semibold tracking-tight">
                SchoolDesk
              </span>
            )}
          </Link>
          {onCollapse && !collapsed && (
            <Button
              size="icon"
              variant="ghost"
              aria-label="Collapse navigation"
              onClick={onCollapse}
              className="hidden shrink-0 lg:inline-flex"
            >
              <PanelLeftClose className="size-4" />
            </Button>
          )}
        </div>
        {!collapsed && (
          <div className="mt-5">
            <p className="mb-1 text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
              Your school
            </p>
            <p className="truncate text-sm font-semibold" title={schoolName}>
              {schoolName}
            </p>
          </div>
        )}
        {collapsed && onCollapse && (
          <Button
            variant="ghost"
            size="icon"
            aria-label="Expand navigation"
            title="Expand navigation"
            onClick={onCollapse}
            className="mt-3 hidden w-full lg:inline-flex"
          >
            <PanelLeftOpen className="size-4" />
          </Button>
        )}
      </div>
      <nav
        aria-label="Main navigation"
        className={cn(
          "sidebar-scroll min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-4",
          collapsed && "px-2",
        )}
      >
        {!collapsed && (
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Workspace
          </p>
        )}
        {navigation.map((nav) => (
          <Fragment key={nav.href}>
            {item(nav.label, nav.href, nav.icon)}
            {nav.label === "Students" &&
              feesAllowed &&
              group(
                "Fees",
                ReceiptText,
                [
                  ["Fee Heads", "heads"],
                  ["Bills", "bills"],
                  ["Payments", "payments"],
                  ["Defaulters", "defaulters"],
                ],
                "/dashboard/fees/",
              )}
            {nav.label === "Students" &&
              attendanceAllowed &&
              group(
                "Attendance",
                CalendarCheck2,
                [
                  ["Mark Attendance", "mark"],
                  ["Monthly Grid", "grid"],
                  ["Absentees", "absentees"],
                  ["Low Attendance", "low"],
                ],
                "/dashboard/attendance/",
              )}
            {nav.label === "Students" &&
              attendanceAllowed &&
              group(
                "Exams",
                ClipboardList,
                [
                  ["Exams", ""],
                  ["Marks Entry", "/marks"],
                  ["Report Cards", "/report-cards"],
                  ["Grading", "/grading"],
                ],
                "/dashboard/exams",
              )}
            {nav.label === "Students" &&
              attendanceAllowed &&
              group(
                "Finance",
                Landmark,
                [
                  ["Summary", ""],
                  ["Expenses", "/expenses"],
                  ["Income", "/income"],
                  ["Profit & Loss", "/profit-loss"],
                ],
                "/dashboard/finance",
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
        <div className="my-4 border-t" />
        {item("School settings", "/dashboard/settings", Settings)}
      </nav>
      <footer
        data-sidebar-footer
        className={cn(
          "mt-auto shrink-0 space-y-2 border-t bg-slate-50 px-5 py-3",
          collapsed && "px-2 text-center",
        )}
      >
        <InstallButton compact={collapsed} />
        <p
          className="text-[11px] leading-5 text-muted-foreground"
          title={"SchoolDesk v1.0.0" + (schoolCode ? " · " + schoolCode : "")}
        >
          {collapsed ? (
            "v1.0.0"
          ) : (
            <>
              SchoolDesk v1.0.0
              {schoolCode && (
                <span className="block truncate">
                  School code · {schoolCode}
                </span>
              )}
            </>
          )}
        </p>
      </footer>
    </div>
  );
}
