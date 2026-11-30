import { QueryClient } from "@tanstack/react-query";
import type { StudentFilters } from "@/types/api";

export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
      mutations: { retry: false },
    },
  });
}
export const queryKeys = {
  campuses: ["campuses"] as const,
  classes: (campusId: string) => ["classes", campusId] as const,
  sections: (classId: string) => ["sections", classId] as const,
  subjects: (classId: string) => ["subjects", classId] as const,
  students: (filters: StudentFilters) => ["students", filters] as const,
  student: (id: string) => ["student", id] as const,
  settings: ["settings"] as const,
  overview: (campusId: string) => ["overview", campusId] as const,
};
