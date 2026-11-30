"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { browserApi } from "@/lib/api-browser";
import { queryKeys } from "@/lib/queries";
import type {
  Class,
  ClassSummary,
  CreateClassRequest,
  UpdateClassRequest,
} from "@/types/api";

export function useClasses(campusId: string) {
  return useQuery({
    queryKey: queryKeys.classes(campusId),
    queryFn: ({ signal }) =>
      browserApi<{ items: ClassSummary[] }>("/classes", {
        query: { campusId },
        signal,
      }).then((result) => result.items),
    enabled: Boolean(campusId),
  });
}
export function useClassMutation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (
      input:
        | { action: "create"; data: CreateClassRequest }
        | { action: "update"; id: string; data: UpdateClassRequest }
        | { action: "delete"; id: string },
    ) =>
      input.action === "create"
        ? browserApi<Class>("/classes", { method: "POST", body: input.data })
        : input.action === "update"
          ? browserApi<Class>(`/classes/${input.id}`, {
              method: "PATCH",
              body: input.data,
            })
          : browserApi<{ deleted: boolean }>(`/classes/${input.id}`, {
              method: "DELETE",
            }),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["classes"] }),
        client.invalidateQueries({ queryKey: ["overview"] }),
        client.invalidateQueries({ queryKey: ["students"] }),
      ]);
    },
  });
}
