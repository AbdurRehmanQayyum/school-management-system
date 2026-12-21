export interface Homework {
  id: string;
  classId: string;
  sectionId: string;
  subjectId: string;
  title: string;
  description: string;
  assignedDate: string;
  dueDate: string;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
}
export type HomeworkInput = Pick<
  Homework,
  | "classId"
  | "sectionId"
  | "subjectId"
  | "title"
  | "description"
  | "assignedDate"
  | "dueDate"
>;
export interface HomeworkFilters {
  classId?: string;
  sectionId?: string;
  subjectId?: string;
  from?: string;
  to?: string;
  page: number;
  pageSize: number;
}
export interface Announcement {
  id: string;
  title: string;
  body: string;
  classId: string | null;
  publishedAt: string;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
}
export type AnnouncementInput = Pick<
  Announcement,
  "title" | "body" | "classId"
>;
export interface AnnouncementFilters {
  classId?: string;
  page: number;
  pageSize: number;
}
