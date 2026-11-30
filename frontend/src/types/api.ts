import type {
  Campus,
  Class,
  Role,
  SchoolSettings,
  Section,
  Student,
  StudentStatus,
  Subject,
} from "./domain";

export type {
  Campus,
  Class,
  Role,
  SchoolSettings,
  Section,
  Student,
  StudentStatus,
  Subject,
};
export interface PagedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
export interface AuthUser {
  id: string;
  username: string;
  role: Role;
  schoolId: string;
  schoolName: string;
  mustChangePassword: boolean;
}
export interface AuthResponse {
  token: string;
  user: AuthUser;
}
export interface LoginRequest {
  schoolCode: string;
  username: string;
  password: string;
}
export interface SetupRequest {
  school: {
    name: string;
    code: string;
    ownerName: string;
    phone: string;
    address: string;
  };
  campusName: string;
  principal: { name: string; username: string; password: string };
  session: { name: string; startDate: string; endDate: string };
}
export interface ProblemDetails {
  type?: string;
  title: string;
  status: number;
  detail?: string;
  errors?: Record<string, string[]>;
}
export interface ClassSummary extends Class {
  sections: Section[];
  sectionCount: number;
  studentCount: number;
}
export interface StudentDetail extends Student {
  className: string;
  sectionName: string;
  classId: string;
}
export interface StudentListResponse extends PagedResult<StudentDetail> {
  suggestedAdmissionNo: string;
}
export interface Overview {
  classes: ClassSummary[];
  activeStudents: number;
  leftStudents: number;
  sections: number;
  subjects: number;
  recentStudents: StudentDetail[];
}
export interface StudentFilters {
  campusId: string;
  classId?: string;
  sectionId?: string;
  status?: StudentStatus | "ALL";
  search?: string;
  page?: number;
  pageSize?: number;
}
export interface CreateCampusRequest {
  name: string;
  phone?: string;
  address?: string;
}
export interface CreateClassRequest {
  campusId: string;
  name: string;
  level: number;
}
export type UpdateClassRequest = Partial<Pick<Class, "name" | "level">>;
export interface CreateSectionRequest {
  classId: string;
  name: string;
  classTeacherId?: string;
}
export type UpdateSectionRequest = Partial<
  Pick<Section, "name" | "classTeacherId">
>;
export interface CreateSubjectRequest {
  classId: string;
  name: string;
}
export type UpdateSubjectRequest = Partial<Pick<Subject, "name">>;
export interface CreateStudentRequest {
  campusId: string;
  sectionId: string;
  admissionNo: string;
  name: string;
  fatherName: string;
  rollNo?: number | null;
  dateOfBirth?: string | null;
  gender?: string;
  cnicBForm?: string;
  mobile?: string;
  address?: string;
  photoUrl?: string;
  admissionDate?: string;
  monthlyDiscount: number;
}
export type UpdateStudentRequest = Partial<
  Omit<CreateStudentRequest, "campusId">
> & { status?: StudentStatus };
export type UpdateSettingsRequest = Partial<
  Omit<SchoolSettings, "id" | "code">
>;
