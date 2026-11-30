import type { AttendanceGrid, GridStudent } from "@/types/attendance";
import { Percentage } from "./AttendanceShared";
import { statusInfo, statusOrder, weekend } from "./format";
export function AttendanceMatrix({
  grid,
  onStudent,
  print = false,
}: {
  grid: AttendanceGrid;
  onStudent?: (student: GridStudent) => void;
  print?: boolean;
}) {
  return (
    <div
      className={
        print
          ? ""
          : "attendance-matrix-scroll max-h-[70dvh] overflow-auto rounded-xl border bg-white"
      }
      tabIndex={print ? undefined : 0}
      role={print ? undefined : "region"}
      aria-label="Monthly attendance matrix"
    >
      <table
        className={`attendance-matrix ${print ? "attendance-matrix-print" : "min-w-max"}`}
      >
        <colgroup>
          <col className="attendance-roll-col" />
          <col className="attendance-name-col" />
          {grid.days.map((day) => (
            <col key={day.day} />
          ))}
          {statusOrder.map((status) => (
            <col key={status} className="attendance-total-col" />
          ))}
          <col className="attendance-percent-col" />
        </colgroup>
        <thead>
          <tr>
            <th className="attendance-roll" scope="col">
              Roll
            </th>
            <th className="attendance-name" scope="col">
              Student
            </th>
            {grid.days.map((day) => (
              <th
                scope="col"
                key={day.day}
                className={weekend(day.date) ? "attendance-weekend" : ""}
                title={`${day.date}${weekend(day.date) ? " · Weekend" : ""}${day.isMarked ? " · Marked" : " · Unmarked"}`}
              >
                <span>{day.day}</span>
                {!print && (
                  <span
                    className={`mx-auto mt-1 block size-1 rounded-full ${day.isMarked ? "bg-primary" : "bg-transparent"}`}
                  />
                )}
              </th>
            ))}
            {statusOrder.map((status) => (
              <th scope="col" key={status} title={statusInfo[status].label}>
                {statusInfo[status].short}
              </th>
            ))}
            <th scope="col">%</th>
          </tr>
        </thead>
        <tbody>
          {grid.students.map((student) => (
            <tr key={student.studentId}>
              <td className="attendance-roll">{student.rollNo ?? "—"}</td>
              <th className="attendance-name" scope="row">
                {onStudent ? (
                  <button
                    type="button"
                    onClick={() => onStudent(student)}
                    className="min-h-11 text-left font-medium text-primary hover:underline"
                  >
                    {student.name}
                  </button>
                ) : (
                  student.name
                )}
              </th>
              {grid.days.map((day) => {
                const status = student.statuses[String(day.day)] ?? null;
                return (
                  <td
                    key={day.day}
                    className={`${weekend(day.date) ? "attendance-weekend" : ""} ${status ? `attendance-status-${status}` : "attendance-unmarked"}`}
                    title={`${student.name} · ${day.date} · ${status ? statusInfo[status].label : "Unmarked"}`}
                  >
                    {status ? statusInfo[status].short : "—"}
                  </td>
                );
              })}
              {statusOrder.map((status) => (
                <td key={status} className="attendance-total">
                  {student.totals[statusInfo[status].field]}
                </td>
              ))}
              <td className="attendance-percentage">
                <Percentage value={student.percentage} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
