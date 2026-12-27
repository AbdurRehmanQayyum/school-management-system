"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { browserApi } from "@/lib/api-browser";
import { errorMessage } from "@/lib/api-error";
import type { PagedResult } from "@/types/api";
import type {
  Teacher,
  Assignment,
  TeacherAccount,
  TeacherOptions,
} from "@/types/teachers";
export type TeacherFilters = {
  search?: string;
  isActive?: string;
  page: number;
  pageSize: number;
};
export const useTeachers = (filters: TeacherFilters) =>
  useQuery({
    queryKey: ["teachers", filters],
    queryFn: ({ signal }) =>
      browserApi<PagedResult<Teacher>>("/teachers", { query: filters, signal }),
  });
export const useAssignments = (id: string) =>
  useQuery({
    queryKey: ["teacher-assignments", id],
    queryFn: ({ signal }) =>
      browserApi<Assignment[]>("/teachers/" + id + "/assignments", { signal }),
  });
export const useTeacherOptions = () =>
  useQuery({
    queryKey: ["teacher-options"],
    queryFn: ({ signal }) =>
      browserApi<TeacherOptions>("/teachers/options", { signal }),
  });
export const useTeacherAccount = (id: string) =>
  useQuery({
    queryKey: ["teacher-account", id],
    queryFn: ({ signal }) =>
      browserApi<TeacherAccount | null>("/teachers/" + id + "/account", {
        signal,
      }),
    retry: false,
  });
export function useTeacherWrite<T = unknown>() {
  const client = useQueryClient();
  return useMutation({
    gcTime: 0,
    mutationFn: ({
      path = "",
      method,
      body,
    }: {
      path?: string;
      method: "POST" | "PUT" | "DELETE";
      body?: unknown;
    }) => browserApi<T>("/teachers" + path, { method, body }),
    onSuccess: async () => {
      await Promise.all(
        [
          "teachers",
          "teacher",
          "teacher-assignments",
          "teacher-account",
          "me-teacher",
          "me-teacher-students",
        ].map((key) => client.invalidateQueries({ queryKey: [key] })),
      );
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}
