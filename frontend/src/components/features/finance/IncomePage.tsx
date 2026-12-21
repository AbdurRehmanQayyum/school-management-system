"use client";
import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Info } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable } from "@/components/shared/DataTable";
import { ErrorState } from "@/components/shared/ErrorState";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Button } from "@/components/ui/button";
import type { IncomeRecord, LedgerFilters } from "@/types/finance";
import { useIncome, useFinanceWrite } from "./data";
import { FinanceMoney, LedgerFiltersForm, useCanManageFinance } from "./Shared";
import { IncomeForm } from "./LedgerForms";
import { financeDate } from "./format";
export default function IncomePage() {
  const canWrite = useCanManageFinance(),
    [filters, setFilters] = useState<LedgerFilters>({ page: 1, pageSize: 20 });
  const query = useIncome(filters),
    write = useFinanceWrite();
  const [form, setForm] = useState<IncomeRecord | "new">(),
    [remove, setRemove] = useState<IncomeRecord>();
  return (
    <>
      <PageHeader
        eyebrow="Finance"
        title="Income"
        description="Record donations, rent, grants and other non-fee income."
        action={
          canWrite && (
            <Button onClick={() => setForm("new")}>Create income</Button>
          )
        }
      />
      <p className="mb-5 flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm leading-6 text-blue-950">
        <Info className="mt-0.5 size-5 shrink-0" />
        <span>
          Fee income is collected through{" "}
          <Link
            className="font-medium underline"
            href="/dashboard/fees/payments"
          >
            Fees → Payments
          </Link>
          . Enter only non-fee income here to avoid recording it twice.
        </span>
      </p>
      <LedgerFiltersForm filters={filters} onApply={setFilters} />
      {query.error ? (
        <ErrorState error={query.error} retry={() => void query.refetch()} />
      ) : (
        <DataTable
          items={query.data?.items ?? []}
          loading={query.isPending}
          emptyTitle="No income found"
          emptyDescription="Record non-fee income or adjust the date filters."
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
              header: "Income No",
              cell: (row) => (
                <span className="whitespace-nowrap font-medium">
                  {row.incomeNo}
                </span>
              ),
            },
            {
              id: "date",
              header: "Date",
              cell: (row) => (
                <span className="whitespace-nowrap">
                  {financeDate(row.incomeDate)}
                </span>
              ),
            },
            { id: "source", header: "Source", cell: (row) => row.source },
            {
              id: "description",
              header: "Description",
              cell: (row) => (
                <span className="block max-w-80 break-words">
                  {row.description || "—"}
                </span>
              ),
            },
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
                    cell: (row: IncomeRecord) => (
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
        <IncomeForm
          income={form === "new" ? undefined : form}
          onClose={() => setForm(undefined)}
        />
      )}
      <ConfirmDialog
        open={Boolean(remove) && canWrite}
        onOpenChange={(open) => !open && setRemove(undefined)}
        title="Delete income?"
        description={`Delete ${remove?.incomeNo ?? "this income"}? Reports will update immediately.`}
        confirmLabel="Delete income"
        pending={write.isPending}
        onConfirm={async () => {
          try {
            await write.mutateAsync({
              path: `incomes/${remove!.id}`,
              method: "DELETE",
            });
            toast.success(`Income ${remove!.incomeNo} deleted`);
            setRemove(undefined);
            setFilters((previous) => ({ ...previous, page: 1 }));
          } catch {}
        }}
      />
    </>
  );
}
