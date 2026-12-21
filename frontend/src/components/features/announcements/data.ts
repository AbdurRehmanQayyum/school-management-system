"use client";
import { useSession } from "next-auth/react";
import { canManageSchoolWork } from "@/components/features/attendance/roles";
import { useQuery } from "@tanstack/react-query";
import { browserApi } from "@/lib/api-browser";
import type { PagedResult } from "@/types/api";
import type { Announcement, AnnouncementFilters } from "@/types/homework";
export const useAnnouncements = (filters: AnnouncementFilters) =>
  useQuery({
    queryKey: ["announcements", filters],
    enabled: canManageSchoolWork(useSession().data?.user.role),
    queryFn: ({ signal }) =>
      browserApi<PagedResult<Announcement>>("/announcements", {
        query: { ...filters },
        signal,
      }),
  });
