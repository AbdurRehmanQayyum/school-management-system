export type Role =
  "SUPER_ADMIN" | "ADMIN" | "PRINCIPAL" | "TEACHER" | "STUDENT" | "PARENT";
export type StudentStatus = "ACTIVE" | "LEFT";
export interface Campus {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
}
export interface Class {
  id: string;
  campusId: string;
  name: string;
  level: number;
}
export interface Section {
  id: string;
  classId: string;
  name: string;
  classTeacherId: string | null;
}
export interface Subject {
  id: string;
  classId: string;
  name: string;
}
export interface Student {
  id: string;
  campusId: string;
  sectionId: string;
  admissionNo: string;
  rollNo: number | null;
  name: string;
  fatherName: string;
  dateOfBirth: string | null;
  gender: string | null;
  cnicBForm: string | null;
  mobile: string | null;
  address: string | null;
  photoUrl: string | null;
  admissionDate: string;
  monthlyDiscount: number;
  status: StudentStatus;
  createdAt: string;
  updatedAt: string;
}
export interface SchoolSettings {
  id: string;
  name: string;
  code: string;
  ownerName: string | null;
  phone: string | null;
  address: string | null;
  logoUrl: string | null;
  feeDueDay: number;
  lateFine: number;
  passingPercentage: number;
  bankName: string | null;
  accountTitle: string | null;
  accountNumber: string | null;
}
