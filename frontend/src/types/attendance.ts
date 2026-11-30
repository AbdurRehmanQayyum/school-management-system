export type AttendanceStatus = "PRESENT" | "ABSENT" | "LEAVE" | "LATE";
export interface AttendanceTotals {
  present: number;
  absent: number;
  leave: number;
  late: number;
  markedDays: number;
  percentage: number;
}
export interface AttendanceStudent {
  studentId: string;
  admissionNo: string;
  name: string;
  rollNo: number | null;
  fatherName: string;
  phone: string | null;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
}
export interface AttendanceGroup {
  class: { id: string; name: string };
  section: { id: string; name: string };
}
export interface SheetStudent {
  studentId: string;
  name: string;
  rollNo: number | null;
  status: AttendanceStatus | null;
  note: string | null;
  isMarked: boolean;
}
export interface AttendanceSheet extends AttendanceGroup {
  date: string;
  students: SheetStudent[];
}
export interface SheetScope {
  classId: string;
  sectionId: string;
  date: string;
}
export interface GridScope {
  classId: string;
  sectionId: string;
  year: number;
  month: number;
}
export interface GridStudent {
  studentId: string;
  name: string;
  rollNo: number | null;
  statuses: Record<string, AttendanceStatus | null>;
  totals: AttendanceTotals;
  percentage: number;
}
export interface AttendanceGrid extends AttendanceGroup {
  year: number;
  month: number;
  days: { day: number; date: string; isMarked: boolean }[];
  students: GridStudent[];
}
export interface AttendanceSummary {
  student: AttendanceStudent;
  year: number;
  month: number | null;
  totals: AttendanceTotals;
  percentage: number;
}
export interface Absentee {
  student: AttendanceStudent;
  note: string | null;
}
export interface LowAttendance {
  student: AttendanceStudent;
  totals: AttendanceTotals;
  percentage: number;
}
export interface AbsenteeFilters {
  date: string;
  classId?: string;
  page?: number;
  pageSize?: number;
}
export interface LowFilters {
  from: string;
  to: string;
  threshold: number;
  classId?: string;
  page?: number;
  pageSize?: number;
}
export interface MarkAttendance extends SheetScope {
  entries: {
    studentId: string;
    status: AttendanceStatus;
    note?: string | null;
  }[];
}
export interface MarkResult {
  saved: number;
  updated: number;
}
