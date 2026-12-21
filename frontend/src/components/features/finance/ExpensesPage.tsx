"use client";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable } from "@/components/shared/DataTable";
import { ErrorState } from "@/components/shared/ErrorState";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Expense, LedgerFilters } from "@/types/finance";
import { useExpenses, useExpenseCategories, useFinanceWrite } from "./data";
import { FinanceMoney, LedgerFiltersForm, useCanManageFinance } from "./Shared";
import { ExpenseForm } from "./LedgerForms";
import { Categories } from "./Categories";
import { financeDate } from "./format";
export default function ExpensesPage() {
  const canWrite = useCanManageFinance(),
    [filters, setFilters] = useState<LedgerFilters>({ page: 1, pageSize: 20 });
  const query = useExpenses(filters),
    categories = useExpenseCategories(),
    write = useFinanceWrite();
  const [form, setForm] = useState<Expense | "new">(),
    [remove, setRemove] = useState<Expense>(),
    [manage, setManage] = useState(false);
  return (
    <>
      <PageHeader
        eyebrow="Finance"
        title="Expenses"
        description="Track school spending and correct bookkeeping entries when needed."
        action={
          canWrite && (
            <div className="flex flex-wrap gap-3">
              <Button variant="outline" onClick={() => setManage(true)}>
                Manage Categories
              </Button>
              <Button onClick={() => setForm("new")}>Create expense</Button>
            </div>
          )
        }
      />
      <LedgerFiltersForm
        filters={filters}
        onApply={setFilters}
        categories={categories.data ?? []}
      />
      {query.error || categories.error ? (
        <ErrorState
          error={query.error ?? categories.error}
          retry={() => {
            void query.refetch();
            void categories.refetch();
          }}
        />
      ) : (
        <DataTable
          items={query.data?.items ?? []}
          loading={query.isPending}
          emptyTitle="No expenses found"
          emptyDescription="Record an expense or adjust the date and category filters."
          pagination={{
            page: filters.page,
            pageSize: filters.pageSize,
            total: query.data?.total ?? 0,
            onChange: (page) =>
              setFilters((previous) => ({ ...previous, page })),
          }}
          columns={[
            {
              id: "number",
              header: "Voucher No",
              cell: (row) => (
                <span className="whitespace-nowrap font-medium">
                  {row.voucherNo}
                </span>
              ),
            },
            {
              id: "date",
              header: "Date",
              cell: (row) => (
                <span className="whitespace-nowrap">
                  {financeDate(row.expenseDate)}
                </span>
              ),
            },
            {
              id: "category",
              header: "Category",
              cell: (row) => (
                <Badge variant="outline">{row.categoryName}</Badge>
              ),
            },
            {
              id: "description",
              header: "Description",
              cell: (row) => (
                <span className="block max-w-72 break-words">
                  {row.description || "—"}
                </span>
              ),
            },
            { id: "paid", header: "Paid To", cell: (row) => row.paidTo || "—" },
            {
              id: "amount",
              header: "Amount",
              cell: (row) => <FinanceMoney value={row.amount} />,
            },
            ...(canWrite
              ? [
                  {
                    id: "actions",
                    header: "Actions",
                    cell: (row: Expense) => (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setForm(row)}
                        >
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setRemove(row)}
                        >
                          Delete
                        </Button>
                      </div>
                    ),
                  },
                ]
              : []),
          ]}
        />
      )}
      {form && canWrite && (
        <ExpenseForm
          expense={form === "new" ? undefined : form}
          onClose={() => setForm(undefined)}
        />
      )}
      {manage && canWrite && <Categories onClose={() => setManage(false)} />}
      <ConfirmDialog
        open={Boolean(remove) && canWrite}
        onOpenChange={(open) => !open && setRemove(undefined)}
        title="Delete expense?"
        description={`Delete ${remove?.voucherNo ?? "this expense"}? Reports will update immediately.`}
        confirmLabel="Delete expense"
        pending={write.isPending}
        onConfirm={async () => {
          try {
            await write.mutateAsync({
              path: `expenses/${remove!.id}`,
              method: "DELETE",
            });
            toast.success(`Expense ${remove!.voucherNo} deleted`);
            setRemove(undefined);
            setFilters((previous) => ({ ...previous, page: 1 }));
          } catch {}
        }}
      />
    </>
  );
}
