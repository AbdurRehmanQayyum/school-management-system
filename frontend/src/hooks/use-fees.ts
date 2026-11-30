"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { browserApi } from "@/lib/api-browser";
import { queryKeys } from "@/lib/queries";
import type { Class, SchoolSettings, PagedResult, Student } from "@/types/api";
import type {
  FeeHead,
  FeeHeadInput,
  Bill,
  BillDetail,
  Payment,
  StudentFeePlan,
  FeePlanInput,
  BillFilters,
  PaymentFilters,
  DefaulterFilters,
  Defaulter,
  PaymentInput,
  GenerateBillsInput,
  GenerateBillsResult,
  StudentRoll,
} from "@/types/fees";

type Filters = Record<string, string | number | undefined>;
export async function allFeePages<T>(
  path: string,
  filters: Filters,
  signal?: AbortSignal,
) {
  const first = await browserApi<PagedResult<T>>(path, {
    query: { ...filters, page: 1, pageSize: 100 },
    signal,
  });
  const items = [...first.items];
  for (let page = 2; page <= Math.ceil(first.total / 100); page++)
    items.push(
      ...(
        await browserApi<PagedResult<T>>(path, {
          query: { ...filters, page, pageSize: 100 },
          signal,
        })
      ).items,
    );
  return items;
}
export function useFeeHeads(
  filters: { isActive?: string; page?: number; pageSize?: number } = {},
) {
  return useQuery({
    queryKey: ["fee-heads", filters],
    queryFn: ({ signal }) =>
      browserApi<PagedResult<FeeHead>>("/fees/heads", {
        query: filters,
        signal,
      }),
  });
}
export function useAllFeeHeads() {
  return useQuery({
    queryKey: ["fee-heads", "all"],
    queryFn: ({ signal }) => allFeePages<FeeHead>("/fees/heads", {}, signal),
  });
}
export function useFeeClasses() {
  return useQuery({
    queryKey: ["fee-classes"],
    queryFn: ({ signal }) => allFeePages<Class>("/classes", {}, signal),
  });
}
export function useFeeRolls() {
  return useQuery({
    queryKey: ["fee-rolls"],
    queryFn: ({ signal }) =>
      browserApi<StudentRoll[]>("/fees/lookups/rolls", { signal }),
  });
}
export function useFeeSchool() {
  return useQuery({
    queryKey: queryKeys.settings,
    queryFn: ({ signal }) =>
      browserApi<SchoolSettings>("/settings", { signal }),
  });
}
export function useFeeStudentSearch(search: string) {
  return useQuery({
    queryKey: ["fee-student-search", search],
    queryFn: ({ signal }) =>
      browserApi<PagedResult<Student>>("/fees/lookups/students", {
        query: { search },
        signal,
      }),
  });
}
export function useFeePlan(id: string) {
  return useQuery({
    queryKey: ["fee-plan", id],
    queryFn: ({ signal }) =>
      browserApi<StudentFeePlan>(`/fees/plans/${id}`, { signal }),
    enabled: Boolean(id),
  });
}
export function useBills(filters: BillFilters) {
  return useQuery({
    queryKey: ["bills", filters],
    queryFn: ({ signal }) =>
      browserApi<PagedResult<Bill>>("/fees/bills", {
        query: { ...filters },
        signal,
      }),
  });
}
export function useBill(id: string) {
  return useQuery({
    queryKey: ["bills", "detail", id],
    queryFn: ({ signal }) =>
      browserApi<BillDetail>(`/fees/bills/${id}`, { signal }),
    enabled: Boolean(id),
  });
}
export function useOpenBills(id: string) {
  return useQuery({
    queryKey: ["fee-open-bills", id],
    queryFn: ({ signal }) =>
      allFeePages<Bill>("/fees/bills", { studentId: id }, signal),
    enabled: Boolean(id),
  });
}
export function usePayments(filters: PaymentFilters) {
  return useQuery({
    queryKey: ["payments", filters],
    queryFn: ({ signal }) =>
      browserApi<PagedResult<Payment>>("/fees/payments", {
        query: { ...filters },
        signal,
      }),
  });
}
export function usePayment(id: string) {
  return useQuery({
    queryKey: ["payments", "detail", id],
    queryFn: ({ signal }) =>
      browserApi<Payment>(`/fees/payments/${id}`, { signal }),
    enabled: Boolean(id),
  });
}
export function useDefaulters(filters: DefaulterFilters) {
  return useQuery({
    queryKey: ["defaulters", filters],
    queryFn: ({ signal }) =>
      browserApi<PagedResult<Defaulter>>("/fees/reports/defaulters", {
        query: { ...filters },
        signal,
      }),
  });
}
export function useAllDefaulters(filters: DefaulterFilters) {
  const { page: _page, pageSize: _size, ...scope } = filters;
  void _page;
  void _size;
  return useQuery({
    queryKey: ["defaulters", "all", scope],
    queryFn: ({ signal }) =>
      allFeePages<Defaulter>("/fees/reports/defaulters", scope, signal),
  });
}
type Change =
  | { action: "head-create"; data: FeeHeadInput }
  | { action: "head-update"; id: string; data: FeeHeadInput }
  | { action: "head-delete"; id: string }
  | { action: "head-active"; id: string; data: { isActive: boolean } }
  | { action: "plan"; id: string; data: FeePlanInput }
  | { action: "generate"; data: GenerateBillsInput }
  | { action: "waive"; id: string }
  | { action: "payment"; data: PaymentInput };
export function useFeeMutation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (change: Change) => {
      switch (change.action) {
        case "head-create":
          return browserApi<FeeHead>("/fees/heads", {
            method: "POST",
            body: change.data,
          });
        case "head-update":
          return browserApi<FeeHead>(`/fees/heads/${change.id}`, {
            method: "PUT",
            body: change.data,
          });
        case "head-delete":
          return browserApi<{ deleted: boolean }>(`/fees/heads/${change.id}`, {
            method: "DELETE",
          });
        case "head-active":
          return browserApi<FeeHead>(`/fees/heads/${change.id}/active`, {
            method: "PATCH",
            body: change.data,
          });
        case "plan":
          return browserApi<StudentFeePlan>(`/fees/plans/${change.id}`, {
            method: "PUT",
            body: change.data,
          });
        case "generate":
          return browserApi<GenerateBillsResult>("/fees/bills/generate", {
            method: "POST",
            body: change.data,
          });
        case "waive":
          return browserApi<BillDetail>(`/fees/bills/${change.id}/waive`, {
            method: "POST",
            body: {},
          });
        case "payment":
          return browserApi<Payment>("/fees/payments", {
            method: "POST",
            body: change.data,
          });
      }
    },
    onSuccess: async () => {
      await Promise.all(
        [
          "fee-heads",
          "fee-plan",
          "bills",
          "payments",
          "defaulters",
          "fee-open-bills",
        ].map((key) => client.invalidateQueries({ queryKey: [key] })),
      );
    },
  });
}
