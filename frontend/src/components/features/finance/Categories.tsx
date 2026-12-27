"use client";
import { StatusBadge as SharedStatusBadge } from "@/components/shared/StatusBadge";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { toast } from "sonner";
import { DataTable } from "@/components/shared/DataTable";
import { FormField } from "@/components/shared/FormField";
import { SubmitButton } from "@/components/shared/SubmitButton";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { ErrorState } from "@/components/shared/ErrorState";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { applyFormErrors } from "@/lib/api-error";
import type { ExpenseCategory } from "@/types/finance";
import { FinanceDialog } from "./Shared";
import { categorySchema } from "./validation";
import { useExpenseCategories, useFinanceWrite } from "./data";
function CategoryForm({
  category,
  onDone,
}: {
  category?: ExpenseCategory;
  onDone: () => void;
}) {
  const write = useFinanceWrite();
  const form = useForm<z.infer<typeof categorySchema>>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: category?.name ?? "",
      isActive: category?.isActive ?? true,
    },
  });
  return (
    <form
      noValidate
      className="flex flex-wrap items-end gap-3 rounded-xl border bg-slate-50 p-4"
      onSubmit={form.handleSubmit(async (values) => {
        try {
          await write.mutateAsync({
            path: category
              ? `expense-categories/${category.id}`
              : "expense-categories",
            method: category ? "PUT" : "POST",
            body: values,
          });
          toast.success(category ? "Category updated" : "Category created");
          form.reset();
          onDone();
        } catch (error) {
          applyFormErrors(error, form.setError);
        }
      })}
    >
      <div className="min-w-40 flex-1">
        <FormField
          id="category-name"
          label="Category name"
          required
          error={form.formState.errors.name?.message}
        >
          <Input
            id="category-name"
            maxLength={200}
            {...form.register("name")}
          />
        </FormField>
      </div>
      <SubmitButton pending={write.isPending}>
        {category ? "Save category" : "Add category"}
      </SubmitButton>
      {category && (
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel edit
        </Button>
      )}
    </form>
  );
}
export function Categories({ onClose }: { onClose: () => void }) {
  const categories = useExpenseCategories(),
    write = useFinanceWrite();
  const [edit, setEdit] = useState<ExpenseCategory>(),
    [remove, setRemove] = useState<ExpenseCategory>(),
    [page, setPage] = useState(1);
  const rows = categories.data ?? [];
  return (
    <FinanceDialog
      title="Manage Categories"
      description="Organize expenses by category. Deactivate a category when existing expenses reference it."
      onClose={onClose}
    >
      <CategoryForm
        key={edit?.id ?? "new"}
        category={edit}
        onDone={() => {
          setEdit(undefined);
          setPage(1);
        }}
      />
      {categories.error ? (
        <ErrorState
          error={categories.error}
          retry={() => void categories.refetch()}
        />
      ) : (
        <DataTable
          items={rows.slice((page - 1) * 10, page * 10)}
          loading={categories.isPending}
          emptyTitle="No expense categories"
          emptyDescription="Add a category to begin recording expenses."
          pagination={{
            page,
            pageSize: 10,
            total: rows.length,
            onChange: setPage,
          }}
          columns={[
            { id: "name", header: "Category", cell: (row) => row.name },
            {
              id: "active",
              header: "Status",
              cell: (row) => (
                <SharedStatusBadge
                  status={row.isActive ? "ACTIVE" : "INACTIVE"}
                >
                  {row.isActive ? "Active" : "Inactive"}
                </SharedStatusBadge>
              ),
            },
            {
              id: "actions",
              header: "Actions",
              cell: (row) => (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEdit(row)}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={write.isPending}
                    onClick={async () => {
                      try {
                        await write.mutateAsync({
                          path: `expense-categories/${row.id}/active`,
                          method: "PATCH",
                          body: { isActive: !row.isActive },
                        });
                        toast.success("Category status updated");
                      } catch {}
                    }}
                    loading={write.isPending}
                  >
                    {row.isActive ? "Deactivate" : "Activate"}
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
          ]}
        />
      )}
      <ConfirmDialog
        open={Boolean(remove)}
        onOpenChange={(open) => !open && setRemove(undefined)}
        title="Delete category?"
        description={`Delete ${remove?.name ?? "this category"}? Referenced categories cannot be deleted.`}
        confirmLabel="Delete category"
        pending={write.isPending}
        onConfirm={async () => {
          try {
            await write.mutateAsync({
              path: `expense-categories/${remove!.id}`,
              method: "DELETE",
            });
            setRemove(undefined);
            setPage(1);
            toast.success("Category deleted");
          } catch {}
        }}
      />
    </FinanceDialog>
  );
}
