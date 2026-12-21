"use client";
import { useQuery } from "@tanstack/react-query";
import { browserApi } from "@/lib/api-browser";
import type { PagedResult } from "@/types/api";
import type { Bill, BillDetail } from "@/types/fees";
import type { AttendanceSummary } from "@/types/attendance";
import type { ReportCard } from "@/types/exams";
import type { Announcement, Homework } from "@/types/homework";
import type { PortalOverview, PortalRange } from "@/types/portal";

export const usePortalOverview = () =>
  useQuery({
    queryKey: ["portal-overview"],
    refetchOnMount: "always",
    queryFn: ({ signal }) =>
      browserApi<PortalOverview>("/portal/overview", { signal }),
  });
export const usePortalBills = (page: number) =>
  useQuery({
    queryKey: ["portal-bills", page],
    queryFn: ({ signal }) =>
      browserApi<PagedResult<Bill>>("/portal/bills", {
        query: { page, pageSize: 10 },
        signal,
      }),
  });
export const usePortalBill = (id: string) =>
  useQuery({
    queryKey: ["portal-bills", "detail", id],
    queryFn: ({ signal }) =>
      browserApi<BillDetail>("/portal/bills/" + encodeURIComponent(id), {
        signal,
      }),
  });
export const usePortalAttendance = (year: number, month: number) =>
  useQuery({
    queryKey: ["portal-attendance", year, month],
    enabled: year >= 1 && year <= 9999 && month >= 1 && month <= 12,
    queryFn: ({ signal }) =>
      browserApi<AttendanceSummary>("/portal/attendance", {
        query: { year, month },
        signal,
      }),
  });
export const usePortalReports = (page: number) =>
  useQuery({
    queryKey:
      page === 1 ? ["portal-report-cards"] : ["portal-report-cards", page],
    queryFn: ({ signal }) =>
      browserApi<PagedResult<ReportCard>>("/portal/report-cards", {
        query: { page, pageSize: 10 },
        signal,
      }),
  });
export const usePortalReport = (id: string) =>
  useQuery({
    queryKey: ["portal-report-cards", "detail", id],
    queryFn: ({ signal }) =>
      browserApi<ReportCard>("/portal/report-cards/" + encodeURIComponent(id), {
        signal,
      }),
  });
export const usePortalHomework = (range: PortalRange) =>
  useQuery({
    queryKey: ["portal-homework", range],
    queryFn: ({ signal }) =>
      browserApi<PagedResult<Homework>>("/portal/homework", {
        query: { ...range },
        signal,
      }),
  });
export const usePortalAnnouncements = (page: number) =>
  useQuery({
    queryKey: ["portal-announcements", page],
    queryFn: ({ signal }) =>
      browserApi<PagedResult<Announcement>>("/portal/announcements", {
        query: { page, pageSize: 10 },
        signal,
      }),
  });
