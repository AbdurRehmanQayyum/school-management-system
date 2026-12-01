"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { browserApi } from "@/lib/api-browser";
import { ApiError, errorMessage } from "@/lib/api-error";
import type { PagedResult } from "@/types/api";
import type {
  Exam,
  ExamType,
  ExamSubjects,
  MarksSheet,
  GradeScale,
  ReportRow,
  ReportCard,
} from "@/types/exams";
export type ExamFilters = {
  status?: string;
  typeId?: string;
  page?: number;
  pageSize?: number;
};
export async function examAllPages<T>(
  path: string,
  query: Record<string, string | number | undefined> = {},
  signal?: AbortSignal,
) {
  const first = await browserApi<PagedResult<T>>(path, {
    query: { ...query, page: 1, pageSize: 100 },
    signal,
  });
  const items = [...first.items];
  for (let page = 2; page <= Math.ceil(first.total / 100); page++)
    items.push(
      ...(
        await browserApi<PagedResult<T>>(path, {
          query: { ...query, page, pageSize: 100 },
          signal,
        })
      ).items,
    );
  return items;
}
export const useExamTypes = () =>
  useQuery({
    queryKey: ["exam-types"],
    queryFn: ({ signal }) => examAllPages<ExamType>("/exams/types", {}, signal),
  });
export const useExamOptions = () =>
  useQuery({
    queryKey: ["exams", "options"],
    queryFn: ({ signal }) => examAllPages<Exam>("/exams", {}, signal),
  });
export const useExams = (filters: ExamFilters) =>
  useQuery({
    queryKey: ["exams", filters],
    queryFn: ({ signal }) =>
      browserApi<PagedResult<Exam>>("/exams", { query: filters, signal }),
  });
export const useExam = (id: string) =>
  useQuery({
    queryKey: ["exam", id],
    queryFn: ({ signal }) => browserApi<Exam>(`/exams/${id}`, { signal }),
    enabled: Boolean(id),
  });
export const useExamSubjects = (examId: string, classId: string) =>
  useQuery({
    queryKey: ["exam-subjects", examId, classId],
    queryFn: ({ signal }) =>
      browserApi<ExamSubjects>(`/exams/${examId}/subjects`, {
        query: { classId },
        signal,
      }),
    enabled: Boolean(examId && classId),
  });
export const useMarksSheet = (id: string) =>
  useQuery({
    queryKey: ["marks-sheet", id],
    queryFn: ({ signal }) =>
      browserApi<MarksSheet>(`/exams/${id}/marks`, { signal }),
    enabled: Boolean(id),
  });
export const useGradeScale = () =>
  useQuery({
    queryKey: ["grade-scale"],
    queryFn: ({ signal }) =>
      browserApi<GradeScale[]>("/exams/grades", { signal }),
  });
export const useReportCards = (
  examId: string,
  classId: string,
  page: number,
  enabled: boolean,
) =>
  useQuery({
    queryKey: ["report-cards", examId, classId, { page }],
    queryFn: ({ signal }) =>
      browserApi<PagedResult<ReportRow>>(`/exams/${examId}/report-cards`, {
        query: { classId, page, pageSize: 20 },
        signal,
      }),
    enabled: Boolean(examId && classId && enabled),
  });
export const useReportCard = (examId: string, studentId: string) =>
  useQuery({
    queryKey: ["report-card", examId, studentId],
    queryFn: ({ signal }) =>
      browserApi<ReportCard>(`/exams/${examId}/report-cards/${studentId}`, {
        signal,
      }),
    enabled: Boolean(examId && studentId),
  });
export function useExamWrite<T = unknown>() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      path,
      method,
      body,
    }: {
      path: string;
      method: "POST" | "PUT" | "PATCH" | "DELETE";
      body?: unknown;
    }) => browserApi<T>(`/exams${path}`, { method, body }),
    onSuccess: async () => {
      await Promise.all(
        [
          "exam-types",
          "exams",
          "exam",
          "exam-subjects",
          "marks-sheet",
          "report-cards",
          "report-card",
          "grade-scale",
        ].map((key) => client.invalidateQueries({ queryKey: [key] })),
      );
    },
    onError: (error) => {
      toast.error(errorMessage(error));
      if (error instanceof ApiError && error.status === 409)
        for (const key of [
          "exam",
          "exams",
          "exam-subjects",
          "marks-sheet",
          "grade-scale",
        ])
          void client.invalidateQueries({ queryKey: [key] });
    },
  });
}
