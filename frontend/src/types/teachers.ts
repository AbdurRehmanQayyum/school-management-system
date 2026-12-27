import type { Class, Section, Subject } from "./api";
export interface TeacherInput {
  name: string;
  fatherName: string | null;
  phone: string | null;
  email: string | null;
  designation: string | null;
  qualification: string | null;
  joiningDate: string | null;
  salary: number | null;
  isActive: boolean;
}
export interface Teacher extends TeacherInput {
  id: string;
  createdAt: string;
  updatedAt: string;
}
export interface AssignmentInput {
  classId: string;
  sectionId: string;
  subjectId: string;
  isClassTeacher: boolean;
  sessionId: string | null;
}
export interface Assignment extends AssignmentInput {
  id: string;
  teacherId: string;
  className: string;
  sectionName: string;
  subjectName: string;
  createdAt: string;
  updatedAt: string;
}
export interface TeacherMe {
  teacher: Teacher;
  assignments: Assignment[];
  activeSession: { id: string; name: string } | null;
}
export interface TeacherAccount {
  id: string;
  username: string;
  teacherId: string;
  teacherName: string;
  isActive: boolean;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
}
export interface Credentials {
  account: TeacherAccount;
  temporaryPassword: string;
}
export interface TeacherOptions {
  classes: Class[];
  sections: Section[];
  subjects: Subject[];
  activeSession: { id: string; name: string } | null;
}
