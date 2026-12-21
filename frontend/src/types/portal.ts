import type { ExamStudent } from "./exams";

export interface PortalReportSummary {
  examId: string;
  examTitle: string;
  percentage: number;
  grade: string;
  position: number;
  classSize: number;
}
export interface PortalOverview {
  student: ExamStudent;
  attendancePercentage: number;
  outstandingFees: number;
  latestReportCard: PortalReportSummary | null;
}
export interface PortalRange {
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}
