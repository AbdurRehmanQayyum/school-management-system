"use client";
import { useSession } from "next-auth/react";
import { canManageSchoolWork } from "@/components/features/attendance/roles";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { browserApi } from "@/lib/api-browser";
import { errorMessage } from "@/lib/api-error";
import type { Class, Section, Subject, PagedResult } from "@/types/api";
import type { Homework, HomeworkFilters } from "@/types/homework";

export interface WorkOptions {
  classes: Class[];
  sections: Section[];
  subjects: Subject[];
}
export function useWorkOptions() {
  return useQuery({
    queryKey: ["homework-options"],
    enabled: canManageSchoolWork(useSession().data?.user.role),
    queryFn: ({ signal }) =>
      browserApi<WorkOptions>("/homework/options", { signal }),
  });
}
export const useHomework = (filters: HomeworkFilters) =>
  useQuery({
    queryKey: ["homework", filters],
    enabled: canManageSchoolWork(useSession().data?.user.role),
    queryFn: ({ signal }) =>
      browserApi<PagedResult<Homework>>("/homework", {
        query: { ...filters },
        signal,
      }),
  });
export function useWorkWrite<T>(
  module: "homework" | "announcements" | "parents",
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      path?: string;
      method: "POST" | "PUT" | "DELETE";
      body?: unknown;
    }) =>
      browserApi<T>("/" + module + (input.path ? "/" + input.path : ""), input),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: [module] });
    },
    onError: (error) => toast.error(errorMessage(error)),
    // Credential mutation results must never become query-cache data.
    gcTime: module === "parents" ? 0 : 5 * 60 * 1000,
  });
}
