"use client";
import { statusTone } from "@/components/shared/status";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/PageHeader";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { ErrorState } from "@/components/shared/ErrorState";
import { EmptyState } from "@/components/shared/EmptyState";
import {
  AttendanceFilters,
  GroupSelectors,
  MonthYearFields,
  useAttendanceGroup,
} from "./AttendanceShared";
import { useAttendanceGrid, useAttendanceSchool } from "./data";
import { statusInfo, statusOrder, validYear } from "./format";
import { AttendanceMatrix } from "./AttendanceMatrix";
import { StudentMonthDialog } from "./AttendanceSummary";
import { RegisterPrint } from "./AttendancePrint";
import "./attendance.css";
export function MonthlyGridPage() {
  const group = useAttendanceGroup();
  const now = new Date();
  const [year, setYear] = useState(now.getUTCFullYear());
  const [month, setMonth] = useState(now.getUTCMonth() + 1);
  const query = useAttendanceGrid({
    classId: group.classId,
    sectionId: group.sectionId,
    year,
    month,
  });
  const school = useAttendanceSchool();
  const [studentId, setStudentId] = useState("");
  const [printing, setPrinting] = useState(false);
  const error = group.error ?? query.error ?? school.error;
  return (
    <>
      <PageHeader
        eyebrow="School-wide attendance"
        title="Monthly grid"
        description="A complete register of marked days. Click a student for their monthly summary."
        action={
          <Button
            variant="outline"
            disabled={!query.data || !school.data || Boolean(error)}
            onClick={() => setPrinting(true)}
          >
            Print Register
          </Button>
        }
      />
      <AttendanceFilters>
        <GroupSelectors group={group} />
        <MonthYearFields
          year={year}
          month={month}
          onYear={setYear}
          onMonth={(value) => setMonth(value ?? 1)}
        />
      </AttendanceFilters>
      {!validYear(year) ? (
        <p role="alert" className="text-destructive">
          Choose a year from 1 to 9999.
        </p>
      ) : error ? (
        <ErrorState
          error={error}
          retry={() => {
            void group.classes.refetch();
            void group.sections.refetch();
            void query.refetch();
            void school.refetch();
          }}
        />
      ) : group.classes.isPending || (group.sectionId && query.isPending) ? (
        <LoadingSkeleton />
      ) : !group.sectionId ? (
        <EmptyState
          title="Choose a class and section"
          description="Select a class and section to view the register."
        />
      ) : query.data && !query.data.students.length ? (
        <EmptyState
          title="No students in this section"
          description="Choose another section or period."
        />
      ) : query.data ? (
        <>
          <div className="mb-4 flex flex-wrap gap-3 text-xs">
            {statusOrder.map((status) => (
              <span
                key={status}
                className={`rounded-md border px-2 py-1 ${statusTone(status)}`}
              >
                {statusInfo[status].short} · {statusInfo[status].label}
              </span>
            ))}
            <span className="py-1 text-muted-foreground">
              — Unmarked · Weekend columns shaded · Below 75% highlighted
            </span>
          </div>
          <AttendanceMatrix
            grid={query.data}
            onStudent={(student) => setStudentId(student.studentId)}
          />
          <p className="mt-4 text-sm text-muted-foreground">
            Percentage uses each student's marked days. Late counts as attended;
            Leave does not.
          </p>
        </>
      ) : null}
      {studentId && (
        <StudentMonthDialog
          studentId={studentId}
          year={year}
          month={month}
          onClose={() => setStudentId("")}
        />
      )}
      {printing && query.data && school.data && (
        <RegisterPrint
          grid={query.data}
          school={school.data}
          onClose={() => setPrinting(false)}
        />
      )}
    </>
  );
}
