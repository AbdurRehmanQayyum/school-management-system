"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast as notify } from "sonner";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable } from "@/components/shared/DataTable";
import { ErrorState } from "@/components/shared/ErrorState";
import { FormField } from "@/components/shared/FormField";
import { SelectField } from "@/components/shared/SelectField";
import { useFeeMutation, useOpenBills, usePayments } from "@/hooks/use-fees";
import { toast } from "@/hooks/use-toast";
import { applyFormErrors, errorMessage } from "@/lib/api-error";
import {
  autoAllocate,
  balance,
  feeDate,
  money,
  openBills,
  safeMoney,
  totalMoney,
} from "@/lib/fees/money";
import { paymentSchema, type PaymentValues } from "@/lib/fees/validation";
import {
  FeeDialog,
  FeeFilters,
  StudentPicker,
  useFeePermission,
} from "./FeesShared";
import { PeriodFilters } from "./BillsPage";
import type { Bill, PaymentFilters, PaymentMethod } from "@/types/fees";

export const methodLabels: Record<PaymentMethod, string> = {
  CASH: "Cash",
  BANK: "Bank",
  CHEQUE: "Cheque",
  ONLINE: "Online",
};
export function PaymentsPage() {
  const [filters, setFilters] = useState<PaymentFilters>({
    page: 1,
    pageSize: 20,
  });
  const query = usePayments(filters);
  const allowed = useFeePermission();
  const [record, setRecord] = useState(false);
  return (
    <>
      <PageHeader
        eyebrow="School-wide fees"
        title="Payments"
        description="A permanent record of every payment and its bill allocations."
        action={
          allowed ? (
            <Button onClick={() => setRecord(true)}>
              <Plus className="size-4" />
              Record payment
            </Button>
          ) : undefined
        }
      />
      <FeeFilters>
        <PeriodFilters
          year={filters.year}
          month={filters.month}
          onChange={(value) =>
            setFilters((current) => ({ ...current, ...value, page: 1 }))
          }
        />
      </FeeFilters>
      {query.isError ? (
        <ErrorState error={query.error} retry={() => void query.refetch()} />
      ) : (
        <DataTable
          items={query.data?.items ?? []}
          loading={query.isPending}
          emptyTitle="No payments found"
          emptyDescription="Recorded payments and receipts will appear here."
          pagination={{
            page: filters.page ?? 1,
            pageSize: 20,
            total: query.data?.total ?? 0,
            onChange: (page) => setFilters((current) => ({ ...current, page })),
          }}
          columns={[
            {
              id: "receipt",
              header: "Receipt no.",
              cell: (row) => (
                <Link
                  className="font-medium text-primary hover:underline"
                  href={`/dashboard/fees/payments/${row.id}`}
                >
                  {row.receiptNo}
                </Link>
              ),
            },
            { id: "date", header: "Date", cell: (row) => feeDate(row.paidAt) },
            {
              id: "student",
              header: "Student",
              cell: (row) => (
                <span>
                  <strong className="block">{row.student.name}</strong>
                  <span className="text-muted-foreground">
                    {row.student.className} · {row.student.sectionName}
                  </span>
                </span>
              ),
            },
            {
              id: "amount",
              header: "Amount",
              cell: (row) => money(row.amount),
            },
            {
              id: "method",
              header: "Method",
              cell: (row) => (
                <Badge variant="secondary">{methodLabels[row.method]}</Badge>
              ),
            },
            {
              id: "note",
              header: "Note",
              cell: (row) => (
                <span className="inline-block max-w-60 whitespace-normal">
                  {row.note || "—"}
                </span>
              ),
            },
            {
              id: "actions",
              header: "Actions",
              cell: (row) => (
                <Link
                  className="text-primary hover:underline"
                  href={`/dashboard/fees/payments/${row.id}?print=1`}
                >
                  View receipt
                </Link>
              ),
            },
          ]}
        />
      )}
      {record && <RecordPaymentDialog onClose={() => setRecord(false)} />}
    </>
  );
}
function RecordPaymentDialog({ onClose }: { onClose: () => void }) {
  const [studentId, setStudentId] = useState("");
  const bills = useOpenBills(studentId);
  return (
    <FeeDialog
      title="Record payment"
      description="Payments are permanent. Review the student, amount and allocation before saving."
      onClose={onClose}
    >
      <div className="space-y-5">
        <StudentPicker value={studentId} onChange={setStudentId} />
        {studentId &&
          (bills.isError ? (
            <ErrorState
              error={bills.error}
              retry={() => void bills.refetch()}
            />
          ) : bills.isPending ? (
            <p role="status">Loading outstanding bills…</p>
          ) : (
            <PaymentForm
              key={`${studentId}:${bills.data.map((bill) => `${bill.id}-${bill.paidAmount}`).join()}`}
              studentId={studentId}
              bills={openBills(bills.data)}
              onClose={onClose}
            />
          ))}
      </div>
    </FeeDialog>
  );
}
function PaymentForm({
  studentId,
  bills,
  onClose,
}: {
  studentId: string;
  bills: Bill[];
  onClose: () => void;
}) {
  const router = useRouter();
  const mutation = useFeeMutation();
  const form = useForm<PaymentValues>({
    resolver: zodResolver(paymentSchema(bills)),
    defaultValues: {
      studentId,
      amount: 0,
      method: "CASH",
      note: "",
      manual: false,
      allocations: bills.map((bill) => ({ billId: bill.id, amount: 0 })),
    },
  });
  const values = form.watch();
  const errors = form.formState.errors;
  const preview = safeMoney(values.amount)
    ? autoAllocate(bills, values.amount)
    : [];
  const allocated = totalMoney(
    values.allocations
      .filter((row) => safeMoney(row.amount))
      .map((row) => row.amount),
  );
  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={form.handleSubmit(async (value) => {
        try {
          const result = await mutation.mutateAsync({
            action: "payment",
            data: {
              studentId,
              amount: value.amount,
              method: value.method,
              note: value.note || undefined,
              ...(value.manual
                ? {
                    allocations: value.allocations.filter(
                      (row) => row.amount > 0,
                    ),
                  }
                : {}),
            },
          });
          if (result && "receiptNo" in result)
            notify.success(`Payment recorded · ${result.receiptNo}`, {
              duration: 10000,
              action: {
                label: "View receipt",
                onClick: () =>
                  router.push(`/dashboard/fees/payments/${result.id}?print=1`),
              },
            });
          onClose();
        } catch (error) {
          applyFormErrors(error, form.setError);
          toast({ title: errorMessage(error), variant: "destructive" });
        }
      })}
    >
      <p className="rounded-lg bg-muted p-3 text-sm">
        Outstanding balance:{" "}
        <strong>{money(totalMoney(bills.map(balance)))}</strong>
      </p>
      {!bills.length && (
        <p className="text-sm">This student has no open bills.</p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="payment-amount"
          label="Amount (PKR)"
          required
          error={errors.amount?.message}
        >
          <Input
            id="payment-amount"
            type="number"
            min="0.01"
            step="0.01"
            {...form.register("amount", { valueAsNumber: true })}
          />
        </FormField>
        <FormField id="payment-method" label="Method">
          <Controller
            name="method"
            control={form.control}
            render={({ field }) => (
              <SelectField
                id="payment-method"
                value={field.value}
                onChange={field.onChange}
                options={Object.entries(methodLabels).map(([value, label]) => ({
                  value,
                  label,
                }))}
              />
            )}
          />
        </FormField>
      </div>
      <FormField id="payment-note" label="Note" error={errors.note?.message}>
        <Input id="payment-note" maxLength={2000} {...form.register("note")} />
      </FormField>
      <label className="flex items-center gap-2 text-sm font-medium">
        <input type="checkbox" {...form.register("manual")} />
        Advanced: allocate manually
      </label>
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className="bg-muted">
            <tr>
              <th className="p-2 text-left">Bill / due date</th>
              <th className="p-2 text-right">Remaining</th>
              <th className="p-2 text-right">
                {values.manual ? "Allocation (PKR)" : "Auto-allocation preview"}
              </th>
            </tr>
          </thead>
          <tbody>
            {bills.map((bill, i) => (
              <tr key={bill.id} className="border-t">
                <td className="p-2">
                  {bill.billNo}
                  <span className="block text-xs text-muted-foreground">
                    {feeDate(bill.dueDate)}
                  </span>
                </td>
                <td className="p-2 text-right">{money(balance(bill))}</td>
                <td className="p-2 text-right">
                  {values.manual ? (
                    <>
                      <Input
                        aria-label={`Allocation for ${bill.billNo}`}
                        className="ml-auto w-32 text-right"
                        type="number"
                        min="0"
                        step="0.01"
                        {...form.register(`allocations.${i}.amount`, {
                          valueAsNumber: true,
                        })}
                      />
                      {errors.allocations?.[i]?.amount?.message && (
                        <p
                          role="alert"
                          className="max-w-52 text-xs text-destructive"
                        >
                          {errors.allocations[i]?.amount?.message}
                        </p>
                      )}
                    </>
                  ) : (
                    money(
                      preview.find((row) => row.billId === bill.id)?.amount ??
                        0,
                    )
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {values.manual ? (
        <>
          <p className="text-sm">
            Allocated: {money(allocated)} /{" "}
            {safeMoney(values.amount) ? money(values.amount) : "—"}
          </p>
          {(errors.allocations?.message ||
            errors.allocations?.root?.message) && (
            <p role="alert" className="text-sm text-destructive">
              {errors.allocations.message || errors.allocations.root?.message}
            </p>
          )}
        </>
      ) : (
        <p className="text-xs text-muted-foreground">
          Preview uses oldest due date first. The server applies the final
          allocation when the payment is recorded.
        </p>
      )}
      <div className="flex justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={mutation.isPending}
          onClick={onClose}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={mutation.isPending || !bills.length}
          loading={mutation.isPending}
        >
          {"Record payment"}
        </Button>
      </div>
    </form>
  );
}
