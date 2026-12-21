"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { toast } from "sonner";
import { FormField } from "@/components/shared/FormField";
import { SelectField } from "@/components/shared/SelectField";
import { SubmitButton } from "@/components/shared/SubmitButton";
import { ErrorState } from "@/components/shared/ErrorState";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { applyFormErrors, errorMessage } from "@/lib/api-error";
import type { Expense, IncomeRecord } from "@/types/finance";
import { FinanceDialog } from "./Shared";
import { useExpenseCategories, useFinanceWrite } from "./data";
import { expenseSchema, incomeSchema } from "./validation";
import { todayUTC } from "./format";

export function ExpenseForm({
  expense,
  onClose,
}: {
  expense?: Expense;
  onClose: () => void;
}) {
  const categories = useExpenseCategories(),
    write = useFinanceWrite<Expense>();
  const form = useForm<z.infer<typeof expenseSchema>>({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      categoryId: expense?.categoryId ?? "",
      expenseDate: expense?.expenseDate ?? todayUTC(),
      amount: expense?.amount ?? 0,
      description: expense?.description ?? "",
      paidTo: expense?.paidTo ?? "",
    },
  });
  return (
    <FinanceDialog
      title={expense ? "Edit expense" : "Create expense"}
      description={
        expense
          ? `Correct ${expense.voucherNo}. Its voucher number stays the same.`
          : "Record a school expense. A voucher number is assigned when saved."
      }
      onClose={onClose}
    >
      {categories.error ? (
        <ErrorState
          error={categories.error}
          retry={() => void categories.refetch()}
        />
      ) : (
        <form
          noValidate
          className="space-y-5"
          onSubmit={form.handleSubmit(async (values) => {
            try {
              const result = await write.mutateAsync({
                path: expense ? `expenses/${expense.id}` : "expenses",
                method: expense ? "PUT" : "POST",
                body: {
                  ...values,
                  description: values.description || null,
                  paidTo: values.paidTo || null,
                },
              });
              toast.success(
                `Expense ${result.voucherNo} ${expense ? "updated" : "created"}`,
              );
              onClose();
            } catch (error) {
              applyFormErrors(error, form.setError);
              form.setError("root", { message: errorMessage(error) });
            }
          })}
        >
          <FormField
            id="expense-category"
            label="Category"
            required
            error={form.formState.errors.categoryId?.message}
          >
            <SelectField
              id="expense-category"
              label="Expense category"
              value={form.watch("categoryId")}
              onChange={(value) =>
                form.setValue("categoryId", value, { shouldValidate: true })
              }
              disabled={categories.isPending || write.isPending}
              options={(categories.data ?? [])
                .filter(
                  (category) =>
                    category.isActive || category.id === expense?.categoryId,
                )
                .map((category) => ({
                  value: category.id,
                  label: `${category.name}${category.isActive ? "" : " (inactive)"}`,
                }))}
            />
          </FormField>
          {categories.data?.length === 0 && (
            <p role="status" className="text-sm text-muted-foreground">
              Add a category using Manage Categories before recording an
              expense.
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="expense-date"
              label="Expense date"
              required
              error={form.formState.errors.expenseDate?.message}
            >
              <Input
                id="expense-date"
                type="date"
                max={todayUTC()}
                {...form.register("expenseDate")}
              />
            </FormField>
            <FormField
              id="expense-amount"
              label="Amount (PKR)"
              required
              error={form.formState.errors.amount?.message}
            >
              <Input
                id="expense-amount"
                type="number"
                inputMode="decimal"
                min="0.01"
                step="0.01"
                {...form.register("amount", { valueAsNumber: true })}
              />
            </FormField>
          </div>
          <FormField
            id="expense-description"
            label="Description"
            error={form.formState.errors.description?.message}
          >
            <Textarea
              id="expense-description"
              maxLength={500}
              {...form.register("description")}
            />
          </FormField>
          <FormField
            id="expense-paid-to"
            label="Paid to"
            error={form.formState.errors.paidTo?.message}
          >
            <Input
              id="expense-paid-to"
              maxLength={200}
              {...form.register("paidTo")}
            />
          </FormField>
          {form.formState.errors.root?.message && (
            <p role="alert" className="text-sm text-red-700">
              {form.formState.errors.root.message}
            </p>
          )}
          <SubmitButton pending={write.isPending}>
            {expense ? "Save expense" : "Create expense"}
          </SubmitButton>
        </form>
      )}
    </FinanceDialog>
  );
}
export function IncomeForm({
  income,
  onClose,
}: {
  income?: IncomeRecord;
  onClose: () => void;
}) {
  const write = useFinanceWrite<IncomeRecord>();
  const form = useForm<z.infer<typeof incomeSchema>>({
    resolver: zodResolver(incomeSchema),
    defaultValues: {
      source: income?.source ?? "",
      incomeDate: income?.incomeDate ?? todayUTC(),
      amount: income?.amount ?? 0,
      description: income?.description ?? "",
    },
  });
  return (
    <FinanceDialog
      title={income ? "Edit income" : "Create income"}
      description={
        income
          ? `Correct ${income.incomeNo}. Its income number stays the same.`
          : "Record non-fee income, such as donations, grants or rent."
      }
      onClose={onClose}
    >
      <form
        noValidate
        className="space-y-5"
        onSubmit={form.handleSubmit(async (values) => {
          try {
            const result = await write.mutateAsync({
              path: income ? `incomes/${income.id}` : "incomes",
              method: income ? "PUT" : "POST",
              body: { ...values, description: values.description || null },
            });
            toast.success(
              `Income ${result.incomeNo} ${income ? "updated" : "created"}`,
            );
            onClose();
          } catch (error) {
            applyFormErrors(error, form.setError);
            form.setError("root", { message: errorMessage(error) });
          }
        })}
      >
        <FormField
          id="income-source"
          label="Source"
          required
          error={form.formState.errors.source?.message}
        >
          <Input
            id="income-source"
            maxLength={100}
            {...form.register("source")}
          />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="income-date"
            label="Income date"
            required
            error={form.formState.errors.incomeDate?.message}
          >
            <Input
              id="income-date"
              type="date"
              max={todayUTC()}
              {...form.register("incomeDate")}
            />
          </FormField>
          <FormField
            id="income-amount"
            label="Amount (PKR)"
            required
            error={form.formState.errors.amount?.message}
          >
            <Input
              id="income-amount"
              type="number"
              inputMode="decimal"
              min="0.01"
              step="0.01"
              {...form.register("amount", { valueAsNumber: true })}
            />
          </FormField>
        </div>
        <FormField
          id="income-description"
          label="Description"
          error={form.formState.errors.description?.message}
        >
          <Textarea
            id="income-description"
            maxLength={500}
            {...form.register("description")}
          />
        </FormField>
        {form.formState.errors.root?.message && (
          <p role="alert" className="text-sm text-red-700">
            {form.formState.errors.root.message}
          </p>
        )}
        <SubmitButton pending={write.isPending}>
          {income ? "Save income" : "Create income"}
        </SubmitButton>
      </form>
    </FinanceDialog>
  );
}
