export interface ExpenseCategory {
  id: string;
  name: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
export interface Expense {
  id: string;
  categoryId: string;
  categoryName: string;
  voucherNo: string;
  expenseDate: string;
  amount: number;
  description: string | null;
  paidTo: string | null;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
}
export interface IncomeRecord {
  id: string;
  incomeNo: string;
  source: string;
  incomeDate: string;
  amount: number;
  description: string | null;
  receivedByUserId: string | null;
  createdAt: string;
  updatedAt: string;
}
export interface FinanceSummary {
  from: string;
  to: string;
  income: { feeCollection: number; otherIncome: number; total: number };
  expenses: {
    total: number;
    byCategory: { categoryId: string; name: string; total: number }[];
  };
  net: number;
}
export interface FinanceTotals {
  feeCollection: number;
  otherIncome: number;
  expenses: number;
  net: number;
}
export interface FinanceMonth extends FinanceTotals {
  month: number;
}
export interface ProfitLoss {
  year: number;
  months: FinanceMonth[];
  totals: FinanceTotals;
}
export type SummaryRange =
  | { year: number; month: number; from?: never; to?: never }
  | { from: string; to: string; year?: never; month?: never };
export interface LedgerFilters {
  categoryId?: string;
  from?: string;
  to?: string;
  page: number;
  pageSize: number;
}
