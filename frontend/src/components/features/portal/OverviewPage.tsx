"use client";
import Link from "next/link";
import {
  CalendarCheck2,
  ReceiptText,
  GraduationCap,
  ArrowUpRight,
} from "lucide-react";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  financeMoney,
  financeDate,
} from "@/components/features/finance/format";
import { ordinal } from "@/components/features/exams/format";
import { ScopeChip } from "@/components/features/homework/Shared";
import { PortalHeading, PortalState, PortalLink, PortalEmpty } from "./Shared";
import { usePortalOverview, usePortalAnnouncements } from "./data";

export function PortalOverviewPage() {
  const overview = usePortalOverview(),
    notices = usePortalAnnouncements(1);
  return (
    <>
      <PortalHeading
        title="Your child's school day"
        description="A little clarity on attendance, fees and learning — all in one place."
      />
      <PortalState query={overview} variant="cards">
        {(view) => (
          <>
            <section
              aria-label="Your child"
              className="mb-6 rounded-2xl border bg-card p-5 sm:p-7"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <p className="mb-2 text-sm font-medium text-primary">
                    Student overview
                  </p>
                  <h2
                    className="max-w-full truncate text-lg font-semibold"
                    title={view.student.name}
                  >
                    {view.student.name}
                  </h2>
                  <p className="mt-2 text-muted-foreground">
                    {view.student.className} / {view.student.sectionName}
                  </p>
                </div>
                <Badge variant="secondary" className="px-3 py-2">
                  Roll no. {view.student.rollNo ?? "—"}
                </Badge>
              </div>
              <dl className="mt-6 grid gap-4 border-t pt-5 sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-muted-foreground">Father name</dt>
                  <dd className="mt-1 font-medium">
                    {view.student.fatherName}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">
                    Admission number
                  </dt>
                  <dd className="mt-1 font-medium">
                    {view.student.admissionNo}
                  </dd>
                </div>
              </dl>
            </section>
            <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Link
                href="/portal/attendance"
                className="min-h-40 rounded-2xl border bg-card p-5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <CalendarCheck2 className="mb-4 size-5 text-primary" />
                <h2 className="text-sm text-muted-foreground">
                  Attendance this month
                </h2>
                <p
                  className={cn(
                    "mt-2 text-3xl font-semibold tabular-nums",
                    view.attendancePercentage >= 75
                      ? "text-emerald-700"
                      : "text-amber-800",
                  )}
                >
                  {view.attendancePercentage}%
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Based on marked school days
                </p>
              </Link>
              <Link
                href="/portal/bills"
                className="min-h-40 rounded-2xl border bg-card p-5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ReceiptText className="mb-4 size-5 text-primary" />
                <h2 className="text-sm text-muted-foreground">
                  Outstanding fees
                </h2>
                <p
                  className={cn(
                    "mt-2 break-words text-3xl font-semibold tabular-nums",
                    view.outstandingFees > 0 && "text-destructive",
                  )}
                >
                  {financeMoney(view.outstandingFees)}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Balance across unpaid and partial bills
                </p>
              </Link>
              {view.latestReportCard ? (
                <Link
                  href={"/portal/report-cards/" + view.latestReportCard.examId}
                  className="min-h-40 rounded-2xl border bg-card p-5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <GraduationCap className="mb-4 size-5 text-primary" />
                  <h2 className="text-sm text-muted-foreground">
                    Latest report card
                  </h2>
                  <p className="mt-2 font-semibold">
                    {view.latestReportCard.examTitle}
                  </p>
                  <div className="mt-3 flex items-center gap-3">
                    <strong className="text-2xl">
                      {view.latestReportCard.percentage}%
                    </strong>
                    <StatusBadge status={view.latestReportCard.grade}>
                      {view.latestReportCard.grade}
                    </StatusBadge>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {ordinal(view.latestReportCard.position)} of{" "}
                    {view.latestReportCard.classSize}
                  </p>
                </Link>
              ) : (
                <div className="min-h-40 rounded-2xl border bg-card p-5">
                  <GraduationCap className="mb-4 size-5 text-primary" />
                  <h2 className="text-sm text-muted-foreground">
                    Latest report card
                  </h2>
                  <p className="mt-3 font-medium">
                    No published report card yet
                  </p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    It will appear here when the school publishes it.
                  </p>
                </div>
              )}
            </div>
          </>
        )}
      </PortalState>
      <section aria-label="Latest announcements">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">From your school</h2>
          <Link
            href="/portal/announcements"
            className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary"
          >
            View all
            <ArrowUpRight className="size-4" />
          </Link>
        </div>
        <PortalState query={notices}>
          {(data) =>
            data.items.length ? (
              <div className="grid gap-3">
                {data.items.slice(0, 3).map((notice) => (
                  <PortalLink
                    key={notice.id}
                    href={"/portal/announcements#notice-" + notice.id}
                    className="border bg-card p-5"
                  >
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <ScopeChip
                        classId={notice.classId}
                        className={overview.data?.student.className}
                      />
                      <span className="text-xs text-muted-foreground">
                        {financeDate(notice.publishedAt)}
                      </span>
                    </div>
                    <h3 className="font-semibold">{notice.title}</h3>
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">
                      {notice.body}
                    </p>
                  </PortalLink>
                ))}
              </div>
            ) : (
              <PortalEmpty
                title="No announcements yet"
                description="New school and class notices will appear here."
              />
            )
          }
        </PortalState>
      </section>
    </>
  );
}
