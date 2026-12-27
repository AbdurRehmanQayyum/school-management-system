import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";
import { apiClient, apiListAll } from "./api-client";
import { ApiError } from "./api-error";
import {
  isParentRole,
  isTeacherRole,
  isStaffRole,
} from "@/components/features/attendance/roles";
import type {
  Campus,
  Class,
  ClassSummary,
  Overview,
  PagedResult,
  SchoolSettings,
  Section,
  Student,
  StudentDetail,
  StudentFilters,
  StudentListResponse,
  Subject,
} from "@/types/api";

export const getDashboardContext = cache(async () => {
  const session = await auth();
  if (!session?.token || session.error) redirect("/login");
  if (isTeacherRole(session.user.role)) redirect("/teacher");
  if (isParentRole(session.user.role)) redirect("/portal");
  if (!isStaffRole(session.user.role)) redirect("/login");
  const [campuses, settings] = await Promise.all([
    apiListAll<Campus>("/campuses"),
    apiClient<SchoolSettings>("/settings"),
  ]);
  const selected = (await cookies()).get("activeCampusId")?.value;
  const campus = campuses.find((item) => item.id === selected) ?? campuses[0];
  return { session, campuses, campusId: campus?.id ?? "", campus, settings };
});

// The W1 backend has no campus/class filters on students or class summary DTO.
// Aggregate its paged responses on the server, then filter before pagination.
export const getCampusData = cache(async (campusId: string) => {
  const campuses = await apiListAll<Campus>("/campuses");
  if (!campuses.some((item) => item.id === campusId))
    throw new ApiError(404, { status: 404, title: "Campus not found." });
  const [classes, schoolStudents] = await Promise.all([
    apiListAll<Class>("/classes", { campusId }),
    apiListAll<Student>("/students"),
  ]);
  const sectionLists = await Promise.all(
    classes.map((item) =>
      apiListAll<Section>("/sections", { classId: item.id }),
    ),
  );
  const sections = sectionLists.flat();
  const sectionMap = new Map(sections.map((item) => [item.id, item]));
  const classMap = new Map(classes.map((item) => [item.id, item]));
  const students: StudentDetail[] = schoolStudents
    .filter((item) => item.campusId === campusId)
    .map((item) => {
      const section = sectionMap.get(item.sectionId);
      return {
        ...item,
        className:
          classMap.get(section?.classId ?? "")?.name ?? "Unassigned class",
        classId: section?.classId ?? "",
        sectionName: section?.name ?? "Unassigned section",
      };
    });
  const summaries: ClassSummary[] = classes.map((item, index) => ({
    ...item,
    sections: sectionLists[index],
    sectionCount: sectionLists[index].length,
    studentCount: students.filter(
      (student) => student.classId === item.id && student.status === "ACTIVE",
    ).length,
  }));
  return { classes: summaries, sections, students };
});

export async function getStudents(
  filters: StudentFilters,
): Promise<StudentListResponse> {
  const data = await getCampusData(filters.campusId);
  const search = filters.search?.trim().toLocaleLowerCase() ?? "";
  const items = data.students
    .filter(
      (student) =>
        (!filters.classId || student.classId === filters.classId) &&
        (!filters.sectionId || student.sectionId === filters.sectionId) &&
        (!filters.status ||
          filters.status === "ALL" ||
          student.status === filters.status) &&
        (!search ||
          [student.name, student.fatherName, student.admissionNo].some(
            (value) => value.toLocaleLowerCase().includes(search),
          )),
    )
    .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  const page = filters.page ?? 1,
    pageSize = filters.pageSize ?? 20;
  const highest = data.students.reduce((max, student) => {
    const number = Number(student.admissionNo.match(/(\d+)$/)?.[1] ?? 0);
    return Number.isSafeInteger(number) && number < Number.MAX_SAFE_INTEGER
      ? Math.max(max, number)
      : max;
  }, 0);
  return {
    items: items.slice((page - 1) * pageSize, page * pageSize),
    total: items.length,
    page,
    pageSize,
    suggestedAdmissionNo: `ADM-${String(highest + 1).padStart(5, "0")}`,
  };
}

export async function getOverview(campusId: string): Promise<Overview> {
  const data = await getCampusData(campusId);
  const subjects = await Promise.all(
    data.classes.map((item) =>
      apiClient<PagedResult<Subject>>("/subjects", {
        query: { classId: item.id, pageSize: 1 },
      }),
    ),
  );
  return {
    classes: data.classes,
    activeStudents: data.students.filter((item) => item.status === "ACTIVE")
      .length,
    leftStudents: data.students.filter((item) => item.status === "LEFT").length,
    sections: data.sections.length,
    subjects: subjects.reduce((sum, item) => sum + item.total, 0),
    recentStudents: [...data.students]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 5),
  };
}

export async function getStudent(id: string): Promise<StudentDetail> {
  const student = await apiClient<Student>(`/students/${id}`);
  const section = await apiClient<Section>(`/sections/${student.sectionId}`);
  const schoolClass = await apiClient<Class>(`/classes/${section.classId}`);
  return {
    ...student,
    className: schoolClass.name,
    classId: schoolClass.id,
    sectionName: section.name,
  };
}
