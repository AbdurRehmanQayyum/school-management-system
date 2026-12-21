"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { browserApi } from "@/lib/api-browser";
import { ApiError, errorMessage } from "@/lib/api-error";
import type { PagedResult } from "@/types/api";
import type {
  Expense,
  ExpenseCategory,
  FinanceSummary,
  IncomeRecord,
  LedgerFilters,
  ProfitLoss,
  SummaryRange,
} from "@/types/finance";

export const useFinanceSummary = (range: SummaryRange) =>
  useQuery({
    queryKey: ["finance-summary", range],
    refetchOnMount: "always",
    queryFn: ({ signal }) =>
      browserApi<FinanceSummary>("/finance/reports/summary", {
        query: { ...range },
        signal,
      }),
  });
export const useExpenses = (filters: LedgerFilters) =>
  useQuery({
    queryKey: ["expenses", filters],
    queryFn: ({ signal }) =>
      browserApi<PagedResult<Expense>>("/finance/expenses", {
        query: { ...filters },
        signal,
      }),
  });
export const useIncome = (filters: LedgerFilters) =>
  useQuery({
    queryKey: ["income", filters],
    queryFn: ({ signal }) =>
      browserApi<PagedResult<IncomeRecord>>("/finance/incomes", {
        query: {
          from: filters.from,
          to: filters.to,
          page: filters.page,
          pageSize: filters.pageSize,
        },
        signal,
      }),
  });
export const useProfitLoss = (year: number) =>
  useQuery({
    queryKey: ["profit-loss", year],
    refetchOnMount: "always",
    queryFn: ({ signal }) =>
      browserApi<ProfitLoss>("/finance/reports/profit-loss", {
        query: { year },
        signal,
      }),
  });
export function useExpenseCategories() {
  return useQuery({
    queryKey: ["expense-categories"],
    queryFn: async ({ signal }) => {
      const first = await browserApi<PagedResult<ExpenseCategory>>(
        "/finance/expense-categories",
        { query: { page: 1, pageSize: 100 }, signal },
      );
      const items = [...first.items];
      for (let page = 2; page <= Math.ceil(first.total / 100); page++)
        items.push(
          ...(
            await browserApi<PagedResult<ExpenseCategory>>(
              "/finance/expense-categories",
              { query: { page, pageSize: 100 }, signal },
            )
          ).items,
        );
      return items;
    },
  });
}
export function useFinanceWrite<T = unknown>() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      path,
      method,
      body,
    }: {
      path: string;
      method: "POST" | "PUT" | "PATCH" | "DELETE";
      body?: unknown;
    }) => browserApi<T>(`/finance/${path}`, { method, body }),
    onSuccess: async () => {
      await Promise.all(
        [
          "finance-summary",
          "expenses",
          "income",
          "expense-categories",
          "profit-loss",
        ].map((key) => client.invalidateQueries({ queryKey: [key] })),
      );
    },
    onError: (error) => {
      toast.error(errorMessage(error));
      if (error instanceof ApiError && error.status === 409)
        void client.invalidateQueries({ queryKey: ["expense-categories"] });
    },
  });
}
