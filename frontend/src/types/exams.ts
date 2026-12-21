export type ExamStatus = "DRAFT" | "ONGOING" | "PUBLISHED";
export interface ExamType {
  id: string;
  name: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
export interface Exam {
  id: string;
  sessionName: string | null;
  examTypeId: string;
  examTypeName: string;
  title: string;
  startDate: string;
  endDate: string | null;
  status: ExamStatus;
  createdAt: string;
  updatedAt: string;
}
export interface ExamCommand {
  typeId: string;
  title: string;
  startDate: string;
  endDate: string | null;
}
export interface ExamSubject {
  id: string;
  examId: string;
  classId: string;
  className: string;
  subjectId: string;
  subjectName: string;
  totalMarks: number;
  passingMarks: number;
  examDate: string | null;
  createdAt: string;
  updatedAt: string;
}
export interface ExamSubjects {
  exam: Exam;
  class: { id: string; name: string };
  items: ExamSubject[];
}
export interface SheetStudent {
  studentId: string;
  name: string;
  rollNo: number | null;
  sectionId: string;
  sectionName: string;
  marks: number | null;
  isAbsent: boolean;
  remarks: string | null;
}
export interface MarksSheet {
  examSubjectId: string;
  exam: Exam;
  class: { id: string; name: string };
  subject: { id: string; name: string };
  totalMarks: number;
  passingMarks: number;
  students: SheetStudent[];
}
export interface MarkEntry {
  studentId: string;
  marks: number;
  isAbsent: boolean;
  remarks: string | null;
}
export interface GradeScale {
  id: string;
  gradeName: string;
  minPercent: number;
  maxPercent: number;
  sortOrder: number;
  remarks: string | null;
  createdAt: string;
  updatedAt: string;
}
export type GradeCommand = Omit<GradeScale, "id" | "createdAt" | "updatedAt">;
export interface ExamStudent {
  studentId: string;
  admissionNo: string;
  name: string;
  fatherName: string;
  phone: string | null;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  rollNo: number | null;
}
export interface ReportRow {
  sessionName: string | null;
  student: ExamStudent;
  obtained: number;
  possible: number;
  percentage: number;
  grade: string;
  position: number;
  absentCount: number;
  unenteredCount: number;
}
export interface ReportSubject {
  subject: { id: string; name: string };
  totalMarks: number;
  passingMarks: number;
  marksObtained: number | null;
  isAbsent: boolean;
  percentage: number | null;
  grade: string;
  isPassed: boolean | null;
  remarks: string | null;
}
export interface ReportCard {
  sessionName: string | null;
  student: ExamStudent;
  exam: Exam;
  subjects: ReportSubject[];
  totals: {
    obtained: number;
    possible: number;
    percentage: number;
    grade: string;
    position: number;
    classSize: number;
  };
  absentCount: number;
  unenteredCount: number;
}
