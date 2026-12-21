"use client";
import { useQuery } from "@tanstack/react-query";
import { browserApi } from "@/lib/api-browser";
import type { PagedResult, StudentDetail } from "@/types/api";
import type { ParentAccount, ParentFilters } from "@/types/parents";
export const useParents = (filters: ParentFilters, enabled = true) =>
  useQuery({
    queryKey: ["parents", filters],
    enabled,
    queryFn: ({ signal }) =>
      browserApi<PagedResult<ParentAccount>>("/parents", {
        query: { ...filters },
        signal,
      }),
  });
export const useParentStudents = (enabled = true) =>
  useQuery({
    queryKey: ["parent-student-options"],
    enabled,
    queryFn: ({ signal }) =>
      browserApi<StudentDetail[]>("/parents/student-options", { signal }),
  });
