export interface ParentAccount {
  id: string;
  username: string;
  displayName: string;
  studentId: string | null;
  studentName: string | null;
  isActive: boolean;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
}
export interface ParentInput {
  studentId: string;
  username: string;
  displayName: string;
  initialPassword?: string;
}
export interface ParentCredentials {
  parent: ParentAccount;
  temporaryPassword: string;
}
export interface ParentPassword {
  id: string;
  temporaryPassword: string;
}
export interface ParentFilters {
  studentId?: string;
  page: number;
  pageSize: number;
}
