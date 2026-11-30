"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { browserApi } from "@/lib/api-browser";
import { queryKeys } from "@/lib/queries";
import type {
  CreateStudentRequest,
  StudentListResponse,
  Student,
  StudentDetail,
  StudentFilters,
  UpdateStudentRequest,
} from "@/types/api";

export function useStudents(filters: StudentFilters) {
  return useQuery({
    queryKey: queryKeys.students(filters),
    queryFn: ({ signal }) =>
      browserApi<StudentListResponse>("/students", {
        query: { ...filters },
        signal,
      }),
    enabled: Boolean(filters.campusId),
    placeholderData: keepPreviousData,
  });
}
export function useStudent(id: string) {
  return useQuery({
    queryKey: queryKeys.student(id),
    queryFn: ({ signal }) =>
      browserApi<StudentDetail>(`/students/${id}`, { signal }),
    enabled: Boolean(id),
  });
}
export function useStudentMutation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (
      input:
        | { action: "create"; data: CreateStudentRequest }
        | { action: "update"; id: string; data: UpdateStudentRequest },
    ) =>
      input.action === "create"
        ? browserApi<Student>("/students", { method: "POST", body: input.data })
        : browserApi<Student>(`/students/${input.id}`, {
            method: "PATCH",
            body: input.data,
          }),
    onSuccess: async () => {
      await Promise.all(
        ["students", "student", "classes", "overview"].map((key) =>
          client.invalidateQueries({ queryKey: [key] }),
        ),
      );
    },
  });
}
