"use client";

import { useQuery } from "@tanstack/react-query";
import { browserApi } from "@/lib/api-browser";
import { queryKeys } from "@/lib/queries";
import type { Campus } from "@/types/api";

export function useCampuses() {
  return useQuery({
    queryKey: queryKeys.campuses,
    queryFn: ({ signal }) =>
      browserApi<{ items: Campus[] }>("/campuses", { signal }).then(
        (result) => result.items,
      ),
  });
}
