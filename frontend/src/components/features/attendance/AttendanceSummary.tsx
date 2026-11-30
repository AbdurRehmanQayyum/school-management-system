"use client";
import { useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/shared/PageHeader";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { ErrorState } from "@/components/shared/ErrorState";
import { useAttendanceSummary, useYearBreakdown } from "./data";
import {
  AttendanceDialog,
  AttendanceFilters,
  MonthYearFields,
  Percentage,
  TotalsCards,
} from "./AttendanceShared";
import { monthLabel, months, validYear } from "./format";
export function StudentMonthDialog({
  studentId,
  year,
  month,
  onClose,
}: {
  studentId: string;
  year: number;
  month: number;
  onClose: () => void;
}) {
  const query = useAttendanceSummary(studentId, year, month);
  return (
    <AttendanceDialog
      title={`Student attendance · ${monthLabel(year, month)}`}
      onClose={onClose}
    >
      {query.isPending ? (
        <LoadingSkeleton />
      ) : query.isError ? (
        <ErrorState error={query.error} retry={() => void query.refetch()} />
      ) : (
        <div className="space-y-5">
          <div>
            <h2 className="text-xl font-semibold">{query.data.student.name}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {query.data.student.className} · {query.data.student.sectionName}{" "}
              · Roll {query.data.student.rollNo ?? "—"}
            </p>
          </div>
          <TotalsCards
            totals={query.data.totals}
            percentage={query.data.percentage}
          />
          {!query.data.totals.markedDays && (
            <p className="text-sm text-muted-foreground">
              No days have been marked for this month.
            </p>
          )}
          <Link
            href={`/dashboard/students/${studentId}/attendance`}
            className="inline-block text-sm text-primary hover:underline"
          >
            View full attendance history →
          </Link>
        </div>
      )}
    </AttendanceDialog>
  );
}
export function StudentAttendancePage({ id }: { id: string }) {
  const now = new Date();
  const [year, setYear] = useState(now.getUTCFullYear());
  const [month, setMonth] = useState<number | undefined>(now.getUTCMonth() + 1);
  const query = useAttendanceSummary(id, year, month);
  const breakdown = useYearBreakdown(id, year);
  const breakdownError = breakdown.find((item) => item.isError);
  return (
    <>
      <Link
        href="/dashboard/students"
        className="mb-5 inline-block text-sm text-primary hover:underline"
      >
        ← All students
      </Link>
      <PageHeader
        title="Student attendance"
        description="Monthly detail and a full-year view of marked attendance."
      />
      <AttendanceFilters>
        <MonthYearFields
          year={year}
          month={month}
          onYear={setYear}
          onMonth={setMonth}
          allowYear
        />
      </AttendanceFilters>
      {!validYear(year) ? (
        <p role="alert" className="text-destructive">
          Choose a year from 1 to 9999.
        </p>
      ) : query.isPending ? (
        <LoadingSkeleton />
      ) : query.isError ? (
        <ErrorState error={query.error} retry={() => void query.refetch()} />
      ) : (
        <>
          <div className="mb-6 rounded-xl border bg-white p-6">
            <h2 className="text-xl font-semibold">{query.data.student.name}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {query.data.student.className} · {query.data.student.sectionName}{" "}
              · Roll {query.data.student.rollNo ?? "—"} ·{" "}
              {query.data.student.admissionNo}
            </p>
            <p className="mt-3 text-sm">
              Father: {query.data.student.fatherName}
              {query.data.student.phone ? ` · ${query.data.student.phone}` : ""}
            </p>
            <p className="mt-3 text-sm font-medium text-primary">
              {month ? monthLabel(year, month) : `Whole year ${year}`}
            </p>
          </div>
          <TotalsCards
            totals={query.data.totals}
            percentage={query.data.percentage}
          />
          <p className="my-4 text-sm text-muted-foreground">
            Present and Late count as attended. Unmarked days are excluded from
            the percentage.
          </p>
          <h2 className="mb-3 mt-7 text-lg font-semibold">
            Year at a glance · {year}
          </h2>
          {breakdownError ? (
            <ErrorState
              error={breakdownError.error}
              retry={() => breakdown.forEach((item) => void item.refetch())}
            />
          ) : (
            <div
              className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6"
              aria-label="Monthly attendance breakdown"
            >
              {breakdown.map((item, index) => (
                <button
                  type="button"
                  key={index}
                  onClick={() => setMonth(index + 1)}
                  aria-label={`${months[index].label} summary`}
                  aria-pressed={month === index + 1}
                  className={`min-h-24 rounded-xl border bg-white p-4 text-left transition-colors hover:border-primary ${month === index + 1 ? "border-primary ring-1 ring-primary" : ""}`}
                >
                  <span className="text-sm font-medium">
                    {months[index].label}
                  </span>
                  {item.isPending ? (
                    <span
                      role="status"
                      className="mt-2 block animate-pulse text-sm text-muted-foreground"
                    >
                      Loading…
                    </span>
                  ) : item.data ? (
                    <>
                      <span className="mt-2 block">
                        <Percentage value={item.data.percentage} />
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {item.data.totals.markedDays} marked days
                      </span>
                    </>
                  ) : null}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}
