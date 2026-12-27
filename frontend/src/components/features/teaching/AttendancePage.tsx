"use client";
import "@/components/features/attendance/attendance.css";
import { useState } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { PortalState } from "@/components/features/portal/Shared";
import { MonthYearFields } from "@/components/features/attendance/AttendanceShared";
import { AttendanceMatrix } from "@/components/features/attendance/AttendanceMatrix";
import { todayUTC } from "@/components/features/attendance/format";
import type {
  AttendanceSheet,
  AttendanceGrid,
  MarkAttendance,
  MarkResult,
} from "@/types/attendance";
import type { Assignment } from "@/types/teachers";
import { TeachingScope, AssignedSelectors, useAssignedScope } from "./Shared";
import { useTeachingQuery, useTeachingWrite } from "./data";
import { AttendanceEditor } from "./AttendanceEditor";
function Attendance({ assignments }: { assignments: Assignment[] }) {
  const scope = useAssignedScope(assignments),
    [mode, setMode] = useState("mark"),
    [date, setDate] = useState(todayUTC),
    [year, setYear] = useState(new Date().getUTCFullYear()),
    [month, setMonth] = useState(new Date().getUTCMonth() + 1),
    write = useTeachingWrite<MarkResult>("attendance/mark");
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(date) && date <= todayUTC(),
    gridValid = Number.isInteger(year) && year >= 1 && year <= 9999;
  const group = { classId: scope.classId, sectionId: scope.sectionId },
    sheetScope = { ...group, date };
  const sheet = useTeachingQuery<AttendanceSheet>(
      "attendance-sheet",
      sheetScope,
      mode === "mark" && valid,
      "attendance/sheet",
    ),
    grid = useTeachingQuery<AttendanceGrid>(
      "attendance-grid",
      { ...group, year, month },
      mode === "grid" && gridValid,
      "attendance/grid",
    );
  return (
    <>
      <div className="mb-5 flex gap-2">
        <Button
          variant={mode === "mark" ? "default" : "outline"}
          onClick={() => setMode("mark")}
        >
          Mark attendance
        </Button>
        <Button
          variant={mode === "grid" ? "default" : "outline"}
          onClick={() => setMode("grid")}
        >
          Monthly grid
        </Button>
      </div>
      <AssignedSelectors
        assignments={assignments}
        scope={scope}
        disabled={write.isPending}
      />
      {mode === "mark" ? (
        <>
          <label className="mb-5 block max-w-xs space-y-2">
            <span className="text-sm font-medium">Attendance date</span>
            <Input
              type="date"
              aria-label="Attendance date"
              value={date}
              max={todayUTC()}
              disabled={write.isPending}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          {!valid ? (
            <p role="alert" className="text-destructive">
              Choose today or a past date.
            </p>
          ) : (
            <PortalState query={sheet}>
              {(data) => (
                <AttendanceEditor
                  key={scope.classId + scope.sectionId + date}
                  sheet={data}
                  pending={write.isPending}
                  save={async (entries: MarkAttendance["entries"]) => {
                    const result = await write.mutateAsync({
                      body: { ...sheetScope, entries },
                    });
                    const fresh = await sheet.refetch();
                    return { result, sheet: fresh.data ?? data };
                  }}
                />
              )}
            </PortalState>
          )}
        </>
      ) : (
        <>
          <div className="mb-5 grid max-w-lg gap-4 sm:grid-cols-2">
            <MonthYearFields
              year={year}
              month={month}
              onYear={setYear}
              onMonth={(m) => setMonth(m ?? 1)}
            />
          </div>
          {!gridValid ? (
            <p role="alert">Enter a year from 1 to 9999.</p>
          ) : (
            <PortalState query={grid}>
              {(data) =>
                data.students.length ? (
                  <AttendanceMatrix grid={data} />
                ) : (
                  <p className="rounded-xl border bg-card p-6">
                    No students in this section.
                  </p>
                )
              }
            </PortalState>
          )}
        </>
      )}
    </>
  );
}
export default function AttendancePage() {
  return (
    <>
      <PageHeader
        title="Attendance"
        description="Mark and review attendance for your assigned sections."
      />
      <TeachingScope>
        {(assignments) => <Attendance assignments={assignments} />}
      </TeachingScope>
    </>
  );
}
