"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { browserApi } from "@/lib/api-browser";
import { queryKeys } from "@/lib/queries";
import type {
  CreateSectionRequest,
  Section,
  UpdateSectionRequest,
} from "@/types/api";

export function useSections(classId: string) {
  return useQuery({
    queryKey: queryKeys.sections(classId),
    queryFn: ({ signal }) =>
      browserApi<{ items: Section[] }>("/sections", {
        query: { classId },
        signal,
      }).then((result) => result.items),
    enabled: Boolean(classId),
  });
}
export function useSectionMutation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (
      input:
        | { action: "create"; data: CreateSectionRequest }
        | { action: "update"; id: string; data: UpdateSectionRequest }
        | { action: "delete"; id: string },
    ) =>
      input.action === "create"
        ? browserApi<Section>("/sections", { method: "POST", body: input.data })
        : input.action === "update"
          ? browserApi<Section>(`/sections/${input.id}`, {
              method: "PATCH",
              body: input.data,
            })
          : browserApi<{ deleted: boolean }>(`/sections/${input.id}`, {
              method: "DELETE",
            }),
    onSuccess: async () => {
      await Promise.all(
        ["sections", "classes", "students", "overview"].map((key) =>
          client.invalidateQueries({ queryKey: [key] }),
        ),
      );
    },
  });
}
