"use client";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/shared/FormField";
import { cn } from "@/lib/utils";
import { PortalHeading, PortalState } from "./Shared";
import { usePortalAttendance } from "./data";

export function PortalAttendancePage() {
  const [period, setPeriod] = useState(() =>
    new Date().toISOString().slice(0, 7),
  );
  const [year, month] = period.split("-").map(Number),
    valid =
      Number.isInteger(year) &&
      year >= 1 &&
      year <= 9999 &&
      Number.isInteger(month) &&
      month >= 1 &&
      month <= 12;
  const query = usePortalAttendance(year, month);
  return (
    <>
      <PortalHeading
        title="Attendance"
        description="A monthly summary of your child's marked school days."
      />
      <div className="mb-6 max-w-xs">
        <FormField id="portal-attendance-month" label="Month">
          <Input
            id="portal-attendance-month"
            className="min-h-11"
            type="month"
            value={period}
            onChange={(event) => setPeriod(event.target.value)}
          />
        </FormField>
      </div>
      {!valid ? (
        <p role="alert" className="text-sm text-destructive">
          Choose a valid month and year.
        </p>
      ) : (
        <PortalState query={query}>
          {(summary) => (
            <section
              className="rounded-2xl border bg-card p-5 sm:p-7"
              aria-label="Monthly attendance summary"
            >
              <h2 className="font-semibold">{summary.student.name}</h2>
              <p
                className={cn(
                  "mt-5 text-4xl font-semibold tabular-nums",
                  summary.percentage >= 75
                    ? "text-emerald-700"
                    : "text-amber-800",
                )}
              >
                {summary.percentage}%
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                Attendance across {summary.totals.markedDays} marked days
              </p>
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  {
                    key: "P",
                    label: "Present",
                    count: summary.totals.present,
                    style: "border-emerald-200 bg-emerald-50 text-emerald-800",
                  },
                  {
                    key: "A",
                    label: "Absent",
                    count: summary.totals.absent,
                    style: "border-amber-200 bg-amber-50 text-amber-900",
                  },
                  {
                    key: "L",
                    label: "Leave",
                    count: summary.totals.leave,
                    style: "border-slate-200 bg-slate-100 text-slate-700",
                  },
                  {
                    key: "La",
                    label: "Late",
                    count: summary.totals.late,
                    style: "border-orange-200 bg-orange-50 text-orange-800",
                  },
                ].map((item) => (
                  <div
                    key={item.key}
                    className={cn("rounded-xl border p-4", item.style)}
                  >
                    <Badge
                      variant="outline"
                      className="mb-3 border-current text-inherit"
                    >
                      {item.key}
                    </Badge>
                    <p className="text-2xl font-semibold tabular-nums">
                      {item.count}
                    </p>
                    <p className="mt-1 text-sm">{item.label}</p>
                  </div>
                ))}
              </div>
              {!summary.totals.markedDays && (
                <p
                  role="status"
                  className="mt-5 rounded-xl bg-muted/50 p-4 text-sm"
                >
                  No attendance has been marked for this month.
                </p>
              )}
              <p className="mt-6 text-sm leading-6 text-muted-foreground">
                Present and late days count towards attendance. Unmarked days
                are excluded. The school provides monthly totals; individual
                daily marks are not available here.
              </p>
            </section>
          )}
        </PortalState>
      )}
    </>
  );
}
