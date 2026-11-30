"use client";
import type { SchoolSettings } from "@/types/api";
import type {
  AttendanceGrid,
  Absentee,
  LowAttendance,
} from "@/types/attendance";
import { PrintOverlay } from "@/components/features/fees/print/PrintOverlay";
import { AttendanceMatrix } from "./AttendanceMatrix";
import { monthLabel, percentageLabel, statusInfo, statusOrder } from "./format";
import "./attendance.css";
import "./attendance-print.css";
function Heading({
  school,
  title,
  scope,
}: {
  school: SchoolSettings;
  title: string;
  scope: string;
}) {
  return (
    <header className="attendance-print-heading">
      <div>
        <h2>{school.name}</h2>
        <p>
          {school.code}
          {school.phone ? ` · ${school.phone}` : ""}
        </p>
      </div>
      <div>
        <h3>{title}</h3>
        <p>{scope}</p>
      </div>
    </header>
  );
}
export function RegisterPrint({
  grid,
  school,
  onClose,
}: {
  grid: AttendanceGrid;
  school: SchoolSettings;
  onClose: () => void;
}) {
  return (
    <PrintOverlay
      title="Attendance register"
      paperLabel="A4 landscape · 8 mm margins · repeating table headers"
      onClose={onClose}
    >
      <article className="attendance-print-paper attendance-register">
        <Heading
          school={school}
          title="ATTENDANCE REGISTER"
          scope={`${grid.class.name} · ${grid.section.name} · ${monthLabel(grid.year, grid.month)}`}
        />
        <AttendanceMatrix grid={grid} print />
        <footer className="attendance-print-footer">
          P Present · A Absent · L Leave · La Late · — Unmarked. Percentage =
          (Present + Late) / marked days × 100. Below 75% is highlighted.
        </footer>
      </article>
    </PrintOverlay>
  );
}
export function AttendanceReportPrint({
  school,
  title,
  scope,
  absentees,
  low,
  onClose,
}: {
  school: SchoolSettings;
  title: string;
  scope: string;
  absentees?: Absentee[];
  low?: LowAttendance[];
  onClose: () => void;
}) {
  const rows = absentees ?? low ?? [];
  return (
    <PrintOverlay title={title} onClose={onClose}>
      <article className="attendance-print-paper attendance-report">
        <Heading school={school} title={title.toUpperCase()} scope={scope} />
        <table>
          <thead>
            <tr>
              <th>Student</th>
              <th>Class / section</th>
              <th>Roll</th>
              {low ? (
                <>
                  <th>Father / phone</th>
                  {statusOrder.map((status) => (
                    <th key={status}>{statusInfo[status].short}</th>
                  ))}
                  <th>%</th>
                </>
              ) : (
                <th>Note</th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.student.studentId}>
                <td>{row.student.name}</td>
                <td>
                  {row.student.className} · {row.student.sectionName}
                </td>
                <td>{row.student.rollNo ?? "—"}</td>
                {"totals" in row ? (
                  <>
                    <td>
                      {row.student.fatherName}
                      <br />
                      {row.student.phone ?? "—"}
                    </td>
                    {statusOrder.map((status) => (
                      <td key={status}>
                        {row.totals[statusInfo[status].field]}
                      </td>
                    ))}
                    <td>{percentageLabel(row.percentage)}</td>
                  </>
                ) : (
                  <td>{row.note ?? "—"}</td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="attendance-print-footer">
          {rows.length} students across all filtered pages
        </p>
      </article>
    </PrintOverlay>
  );
}
