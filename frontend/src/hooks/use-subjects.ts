"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { browserApi } from "@/lib/api-browser";
import { queryKeys } from "@/lib/queries";
import type {
  CreateSubjectRequest,
  Subject,
  UpdateSubjectRequest,
} from "@/types/api";

export function useSubjects(classId: string) {
  return useQuery({
    queryKey: queryKeys.subjects(classId),
    queryFn: ({ signal }) =>
      browserApi<{ items: Subject[] }>("/subjects", {
        query: { classId },
        signal,
      }).then((result) => result.items),
    enabled: Boolean(classId),
  });
}
export function useSubjectMutation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (
      input:
        | { action: "create"; data: CreateSubjectRequest }
        | { action: "update"; id: string; data: UpdateSubjectRequest }
        | { action: "delete"; id: string },
    ) =>
      input.action === "create"
        ? browserApi<Subject>("/subjects", { method: "POST", body: input.data })
        : input.action === "update"
          ? browserApi<Subject>(`/subjects/${input.id}`, {
              method: "PATCH",
              body: input.data,
            })
          : browserApi<{ deleted: boolean }>(`/subjects/${input.id}`, {
              method: "DELETE",
            }),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["subjects"] }),
        client.invalidateQueries({ queryKey: ["overview"] }),
      ]);
    },
  });
}
