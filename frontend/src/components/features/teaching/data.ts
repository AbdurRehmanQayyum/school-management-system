"use client";
import { useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { browserApi } from "@/lib/api-browser";
import { errorMessage } from "@/lib/api-error";
import type { TeacherMe, Assignment } from "@/types/teachers";
import type { PagedResult } from "@/types/api";
import type { AttendanceStudent } from "@/types/attendance";
export const effectiveAssignments = (me: TeacherMe) =>
  me.assignments.filter(
    (a) => a.sessionId === null || a.sessionId === me.activeSession?.id,
  );
export const useTeacherMe = () =>
  useQuery({
    queryKey: ["me-teacher"],
    queryFn: ({ signal }) => browserApi<TeacherMe>("/teaching/me", { signal }),
  });
export const useRoster = (
  a: Pick<Assignment, "classId" | "sectionId">,
  page = 1,
) =>
  useQuery({
    queryKey: ["me-teacher-students", a.classId, a.sectionId, { page }],
    queryFn: ({ signal }) =>
      browserApi<PagedResult<AttendanceStudent>>("/teaching/students", {
        query: {
          classId: a.classId,
          sectionId: a.sectionId,
          page,
          pageSize: 20,
        },
        signal,
      }),
  });
export function useTeachingQuery<T>(
  key: string,
  query: Record<string, string | number | undefined> = {},
  enabled = true,
  path = key,
) {
  const result = useQuery({
    queryKey: ["teacher-" + key, query],
    queryFn: ({ signal }) =>
      browserApi<T>("/teaching/" + path, { query, signal }),
    enabled,
  });
  useEffect(() => {
    if (result.error) toast.error(errorMessage(result.error));
  }, [result.error]);
  return result;
}
export function useTeachingWrite<T = unknown>(module: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      path = "",
      method = "POST",
      body,
    }: {
      path?: string;
      method?: "POST" | "PUT";
      body: unknown;
    }) => browserApi<T>("/teaching/" + module + path, { method, body }),
    onSuccess: () =>
      client.invalidateQueries({
        predicate: (q) =>
          typeof q.queryKey[0] === "string" &&
          q.queryKey[0].startsWith("teacher-"),
      }),
    onError: (e) => toast.error(errorMessage(e)),
  });
}
