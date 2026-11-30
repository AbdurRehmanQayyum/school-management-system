"use client";
import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { browserApi } from "@/lib/api-browser";
import { queryKeys } from "@/lib/queries";
import type { Class, Section, SchoolSettings, PagedResult } from "@/types/api";
import type {
  AttendanceSheet,
  AttendanceGrid,
  AttendanceSummary,
  SheetScope,
  GridScope,
  AbsenteeFilters,
  LowFilters,
  Absentee,
  LowAttendance,
  MarkAttendance,
  MarkResult,
} from "@/types/attendance";
import { validYear } from "./format";
type Filters = Record<string, string | number | undefined>;
async function allPages<T>(path: string, query: Filters, signal?: AbortSignal) {
  const first = await browserApi<PagedResult<T>>(path, {
    query: { ...query, page: 1, pageSize: 100 },
    signal,
  });
  const rows = [...first.items];
  for (let page = 2; page <= Math.ceil(first.total / 100); page++)
    rows.push(
      ...(
        await browserApi<PagedResult<T>>(path, {
          query: { ...query, page, pageSize: 100 },
          signal,
        })
      ).items,
    );
  return rows;
}
export function useAttendanceClasses() {
  return useQuery({
    queryKey: ["attendance-classes"],
    queryFn: ({ signal }) => allPages<Class>("/classes", {}, signal),
  });
}
export function useAttendanceSections(classId: string) {
  return useQuery({
    queryKey: ["attendance-sections", classId],
    queryFn: ({ signal }) =>
      allPages<Section>("/sections", { classId }, signal),
    enabled: Boolean(classId),
  });
}
export function useAttendanceSchool() {
  return useQuery({
    queryKey: queryKeys.settings,
    queryFn: ({ signal }) =>
      browserApi<SchoolSettings>("/settings", { signal }),
  });
}
export const sheetKey = (scope: SheetScope) =>
  ["attendance-sheet", scope] as const;
export function useAttendanceSheet(scope: SheetScope, enabled = true) {
  return useQuery({
    queryKey: sheetKey(scope),
    queryFn: ({ signal }) =>
      browserApi<AttendanceSheet>("/attendance/sheet", {
        query: { ...scope },
        signal,
      }),
    enabled: enabled && Boolean(scope.classId && scope.sectionId && scope.date),
  });
}
export function useAttendanceGrid(scope: GridScope) {
  return useQuery({
    queryKey: ["attendance-grid", scope],
    queryFn: ({ signal }) =>
      browserApi<AttendanceGrid>("/attendance/grid", {
        query: { ...scope },
        signal,
      }),
    enabled: Boolean(
      scope.classId &&
      scope.sectionId &&
      validYear(scope.year) &&
      scope.month >= 1 &&
      scope.month <= 12,
    ),
  });
}
export function useAttendanceAbsentees(filters: AbsenteeFilters) {
  return useQuery({
    queryKey: ["attendance-absentees", filters],
    queryFn: ({ signal }) =>
      browserApi<PagedResult<Absentee>>("/attendance/absentees", {
        query: { ...filters },
        signal,
      }),
    enabled: Boolean(filters.date),
  });
}
export function useAllAbsentees(filters: AbsenteeFilters) {
  const { page: _page, pageSize: _size, ...query } = filters;
  void _page;
  void _size;
  return useQuery({
    queryKey: ["attendance-absentees", "all", query],
    queryFn: ({ signal }) =>
      allPages<Absentee>("/attendance/absentees", query, signal),
  });
}
export function useAttendanceLow(filters: LowFilters) {
  return useQuery({
    queryKey: ["attendance-low", filters],
    queryFn: ({ signal }) =>
      browserApi<PagedResult<LowAttendance>>("/attendance/reports/low", {
        query: { ...filters },
        signal,
      }),
  });
}
export function useAllLowAttendance(filters: LowFilters) {
  const { page: _page, pageSize: _size, ...query } = filters;
  void _page;
  void _size;
  return useQuery({
    queryKey: ["attendance-low", "all", query],
    queryFn: ({ signal }) =>
      allPages<LowAttendance>("/attendance/reports/low", query, signal),
  });
}
const summaryOptions = (studentId: string, year: number, month?: number) => ({
  queryKey: ["attendance-summary", studentId, year, month ?? null],
  queryFn: ({ signal }: { signal: AbortSignal }) =>
    browserApi<AttendanceSummary>(`/attendance/students/${studentId}/summary`, {
      query: { year, month },
      signal,
    }),
  enabled: Boolean(studentId && validYear(year)),
});
export function useAttendanceSummary(
  studentId: string,
  year: number,
  month?: number,
) {
  return useQuery(summaryOptions(studentId, year, month));
}
export function useYearBreakdown(studentId: string, year: number) {
  return useQueries({
    queries: Array.from({ length: 12 }, (_, index) =>
      summaryOptions(studentId, year, index + 1),
    ),
  });
}
export function useMarkAttendance() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (command: MarkAttendance) =>
      browserApi<MarkResult>("/attendance/mark", {
        method: "POST",
        body: command,
      }),
    onSuccess: async () => {
      await Promise.all(
        [
          "attendance-sheet",
          "attendance-grid",
          "attendance-summary",
          "attendance-absentees",
          "attendance-low",
        ].map((key) => client.invalidateQueries({ queryKey: [key] })),
      );
    },
  });
}
