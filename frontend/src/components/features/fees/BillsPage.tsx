"use client";
import { useState } from "react";
import Link from "next/link";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable } from "@/components/shared/DataTable";
import { ErrorState } from "@/components/shared/ErrorState";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { FormField } from "@/components/shared/FormField";
import { SelectField } from "@/components/shared/SelectField";
import { SubmitButton } from "@/components/shared/SubmitButton";
import { useBills, useFeeMutation } from "@/hooks/use-fees";
import { toast } from "@/hooks/use-toast";
import { applyFormErrors, errorMessage } from "@/lib/api-error";
import { balance, feeDate, money, period } from "@/lib/fees/money";
import { generationSchema, type GenerationValues } from "@/lib/fees/validation";
import {
  ClassSelect,
  FeeDialog,
  FeeFilters,
  FilterField,
  monthOptions,
  StatusBadge,
  statusLabels,
  StudentPicker,
  useFeePermission,
} from "./FeesShared";
import type { Bill, BillFilters, BillStatus } from "@/types/fees";

export function PeriodFilters({
  year,
  month,
  onChange,
}: {
  year?: number;
  month?: number;
  onChange: (value: { year?: number; month?: number }) => void;
}) {
  return (
    <>
      <FilterField label="Year">
        <Input
          aria-label="Filter by year"
          type="number"
          min="1"
          max="9999"
          placeholder="All years"
          value={year ?? ""}
          onChange={(event) =>
            onChange({
              year: event.target.value ? Number(event.target.value) : undefined,
            })
          }
        />
      </FilterField>
      <FilterField label="Month">
        <SelectField
          label="Filter by month"
          value={month ? String(month) : "ALL"}
          onChange={(value) =>
            onChange({ month: value === "ALL" ? undefined : Number(value) })
          }
          options={[{ value: "ALL", label: "All months" }, ...monthOptions]}
        />
      </FilterField>
    </>
  );
}
export function BillsPage() {
  const [filters, setFilters] = useState<BillFilters>({
    page: 1,
    pageSize: 20,
  });
  const update = (next: Partial<BillFilters>) =>
    setFilters((current) => ({ ...current, ...next, page: 1 }));
  const query = useBills(filters);
  const allowed = useFeePermission();
  const [generate, setGenerate] = useState(false);
  const [waive, setWaive] = useState<Bill | null>(null);
  return (
    <>
      <PageHeader
        eyebrow="School-wide fees"
        title="Bills"
        description="Generate charges, follow balances and keep a clear payment history."
        action={
          allowed ? (
            <Button onClick={() => setGenerate(true)}>
              <Plus className="size-4" />
              Generate bills
            </Button>
          ) : undefined
        }
      />
      <FeeFilters>
        <FilterField label="Class">
          <ClassSelect
            value={filters.classId ?? ""}
            onChange={(classId) => update({ classId: classId || undefined })}
          />
        </FilterField>
        <PeriodFilters
          year={filters.year}
          month={filters.month}
          onChange={update}
        />
        <FilterField label="Status">
          <SelectField
            label="Filter by status"
            value={filters.status ?? "ALL"}
            onChange={(value) =>
              update({
                status: value === "ALL" ? undefined : (value as BillStatus),
              })
            }
            options={[
              { value: "ALL", label: "All statuses" },
              ...Object.entries(statusLabels).map(([value, label]) => ({
                value,
                label,
              })),
            ]}
          />
        </FilterField>
      </FeeFilters>
      {query.isError ? (
        <ErrorState error={query.error} retry={() => void query.refetch()} />
      ) : (
        <DataTable
          items={query.data?.items ?? []}
          loading={query.isPending}
          emptyTitle="No bills found"
          emptyDescription="Choose another period or generate bills from your students' fee plans."
          pagination={{
            page: filters.page ?? 1,
            pageSize: 20,
            total: query.data?.total ?? 0,
            onChange: (page) => setFilters((current) => ({ ...current, page })),
          }}
          columns={[
            {
              id: "bill",
              header: "Bill no.",
              cell: (row) => (
                <Link
                  className="font-medium text-primary hover:underline"
                  href={`/dashboard/fees/bills/${row.id}`}
                >
                  {row.billNo}
                </Link>
              ),
            },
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
              id: "period",
              header: "Period",
              cell: (row) =>
                row.frequency === "ONE_TIME"
                  ? "One-time"
                  : period(row.year, row.month),
            },
            {
              id: "due",
              header: "Due date",
              cell: (row) => feeDate(row.dueDate),
            },
            { id: "net", header: "Net", cell: (row) => money(row.netAmount) },
            {
              id: "paid",
              header: "Paid",
              cell: (row) => money(row.paidAmount),
            },
            {
              id: "balance",
              header: "Balance",
              cell: (row) => money(balance(row)),
            },
            {
              id: "status",
              header: "Status",
              cell: (row) => <StatusBadge status={row.status} />,
            },
            {
              id: "actions",
              header: "Actions",
              cell: (row) => (
                <div className="flex items-center gap-3">
                  <Link
                    className="text-primary hover:underline"
                    href={`/dashboard/fees/bills/${row.id}`}
                  >
                    View
                  </Link>
                  <Link
                    className="text-primary hover:underline"
                    href={`/dashboard/fees/bills/${row.id}?print=1`}
                  >
                    Print
                  </Link>
                  {allowed &&
                    row.status !== "PAID" &&
                    row.status !== "WAIVED" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setWaive(row)}
                      >
                        Waive
                      </Button>
                    )}
                </div>
              ),
            },
          ]}
        />
      )}
      {generate && <GenerateBillsDialog onClose={() => setGenerate(false)} />}
      <WaiveBillDialog bill={waive} onClose={() => setWaive(null)} />
    </>
  );
}
export function WaiveBillDialog({
  bill,
  onClose,
}: {
  bill: Bill | null;
  onClose: () => void;
}) {
  const mutation = useFeeMutation();
  return (
    <ConfirmDialog
      open={Boolean(bill)}
      onOpenChange={(open) => !open && onClose()}
      title={`Waive ${bill?.billNo}?`}
      description="Waived bills are removed from outstanding collections. Payment history is preserved. This cannot be undone here."
      confirmLabel="Waive bill"
      pending={mutation.isPending}
      onConfirm={async () => {
        if (!bill) return;
        try {
          await mutation.mutateAsync({ action: "waive", id: bill.id });
          toast({ title: "Bill waived" });
          onClose();
        } catch (error) {
          toast({ title: errorMessage(error), variant: "destructive" });
        }
      }}
    />
  );
}
function GenerateBillsDialog({ onClose }: { onClose: () => void }) {
  const now = new Date();
  const mutation = useFeeMutation();
  const form = useForm<GenerationValues>({
    resolver: zodResolver(generationSchema),
    defaultValues: {
      mode: "MONTHLY",
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      classId: "",
      studentId: "",
      dueDate: "",
    },
  });
  const mode = form.watch("mode");
  const errors = form.formState.errors;
  return (
    <FeeDialog
      title="Generate bills"
      description="Re-running is safe: existing monthly bills and previously billed one-time heads are skipped. Students need a fee plan first."
      onClose={onClose}
      pending={mutation.isPending}
    >
      <form
        noValidate
        className="space-y-5"
        onSubmit={form.handleSubmit(async (values) => {
          try {
            const result = await mutation.mutateAsync({
              action: "generate",
              data: {
                mode: values.mode,
                ...(values.mode === "MONTHLY"
                  ? {
                      year: values.year,
                      month: values.month,
                      classId: values.classId || undefined,
                    }
                  : { studentId: values.studentId }),
                dueDate: values.dueDate || undefined,
              },
            });
            if (result && "created" in result)
              toast({
                title: `${result.created} created · ${result.skipped} skipped`,
              });
            onClose();
          } catch (error) {
            applyFormErrors(error, form.setError);
            toast({ title: errorMessage(error), variant: "destructive" });
          }
        })}
      >
        <FormField id="generate-mode" label="Mode">
          <Controller
            name="mode"
            control={form.control}
            render={({ field }) => (
              <SelectField
                id="generate-mode"
                value={field.value}
                onChange={field.onChange}
                options={[
                  { value: "MONTHLY", label: "Monthly" },
                  { value: "ONE_TIME", label: "One-time" },
                ]}
              />
            )}
          />
        </FormField>
        {mode === "MONTHLY" ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="generate-year"
              label="Year"
              error={errors.year?.message}
            >
              <Input
                id="generate-year"
                type="number"
                {...form.register("year", { valueAsNumber: true })}
              />
            </FormField>
            <FormField
              id="generate-month"
              label="Month"
              error={errors.month?.message}
            >
              <Controller
                name="month"
                control={form.control}
                render={({ field }) => (
                  <SelectField
                    id="generate-month"
                    value={String(field.value)}
                    onChange={(value) => field.onChange(Number(value))}
                    options={monthOptions}
                  />
                )}
              />
            </FormField>
            <Controller
              name="classId"
              control={form.control}
              render={({ field }) => (
                <ClassSelect
                  id="generate-class"
                  label="Generate for class"
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
          </div>
        ) : (
          <FormField
            id="generate-student"
            label="Student"
            error={errors.studentId?.message}
          >
            <Controller
              name="studentId"
              control={form.control}
              render={({ field }) => (
                <StudentPicker
                  id="generate-student"
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
          </FormField>
        )}
        <FormField
          id="generate-due"
          label="Due date (optional)"
          description="Leave blank to use the server's default due date."
          error={errors.dueDate?.message}
        >
          <Input id="generate-due" type="date" {...form.register("dueDate")} />
        </FormField>
        {mutation.isPending && (
          <p role="status" className="mutation-progress">
            Generating bills…
          </p>
        )}
        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={mutation.isPending}
          >
            Cancel
          </Button>
          <SubmitButton pending={mutation.isPending}>
            Generate bills
          </SubmitButton>
        </div>
      </form>
    </FeeDialog>
  );
}
