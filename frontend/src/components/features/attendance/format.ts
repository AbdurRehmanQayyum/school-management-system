import type { AttendanceStatus } from "@/types/attendance";
export const todayUTC = () => new Date().toISOString().slice(0, 10);
export const monthStart = () => todayUTC().slice(0, 7) + "-01";
export const validYear = (value: number) =>
  Number.isInteger(value) && value >= 1 && value <= 9999;
export function dateLabel(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
}
export const months = Array.from({ length: 12 }, (_, index) => ({
  value: String(index + 1),
  label: new Intl.DateTimeFormat("en-GB", {
    month: "long",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(2026, index, 1))),
}));
export const monthLabel = (year: number, month: number) =>
  `${months[month - 1]?.label ?? ""} ${year}`;
export const statusOrder: AttendanceStatus[] = [
  "PRESENT",
  "ABSENT",
  "LEAVE",
  "LATE",
];
export const statusInfo: Record<
  AttendanceStatus,
  {
    label: string;
    short: string;
    color: string;
    field: "present" | "absent" | "leave" | "late";
  }
> = {
  PRESENT: {
    label: "Present",
    short: "P",
    color: "bg-emerald-50 text-emerald-800 border-emerald-200",
    field: "present",
  },
  ABSENT: {
    label: "Absent",
    short: "A",
    color: "bg-amber-50 text-amber-900 border-amber-200",
    field: "absent",
  },
  LEAVE: {
    label: "Leave",
    short: "L",
    color: "bg-slate-100 text-slate-700 border-slate-200",
    field: "leave",
  },
  LATE: {
    label: "Late",
    short: "La",
    color: "bg-orange-50 text-orange-800 border-orange-200",
    field: "late",
  },
};
export function keyStatus(key: string): AttendanceStatus | undefined {
  return (
    { p: "PRESENT", a: "ABSENT", l: "LEAVE", t: "LATE" } as Record<
      string,
      AttendanceStatus
    >
  )[key.toLowerCase()];
}
export const weekend = (date: string) =>
  [0, 6].includes(new Date(`${date}T00:00:00Z`).getUTCDay());
export const percentageLabel = (percentage: number) =>
  `${percentage.toFixed(1)}%`;
