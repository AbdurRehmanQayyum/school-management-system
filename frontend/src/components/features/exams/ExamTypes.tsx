"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/shared/DataTable";
import { FormField } from "@/components/shared/FormField";
import { SubmitButton } from "@/components/shared/SubmitButton";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { ErrorState } from "@/components/shared/ErrorState";
import { applyFormErrors } from "@/lib/api-error";
import type { ExamType } from "@/types/exams";
import { ExamDialog } from "./Shared";
import { useExamTypes, useExamWrite } from "./data";
import { typeSchema } from "./validation";
function TypeForm({ type, onDone }: { type?: ExamType; onDone: () => void }) {
  const write = useExamWrite();
  const form = useForm<z.infer<typeof typeSchema>>({
    resolver: zodResolver(typeSchema),
    defaultValues: { name: type?.name ?? "", isActive: type?.isActive ?? true },
  });
  return (
    <form
      className="flex flex-wrap items-end gap-3 rounded-lg border bg-slate-50 p-4"
      noValidate
      onSubmit={form.handleSubmit(async (values) => {
        try {
          await write.mutateAsync({
            path: type ? `/types/${type.id}` : "/types",
            method: type ? "PUT" : "POST",
            body: values,
          });
          toast.success(type ? "Exam type updated" : "Exam type created");
          form.reset();
          onDone();
        } catch (error) {
          applyFormErrors(error, form.setError);
        }
      })}
    >
      <div className="min-w-48 flex-1">
        <FormField
          id="type-name"
          label="Type name"
          required
          error={form.formState.errors.name?.message}
        >
          <Input id="type-name" {...form.register("name")} maxLength={200} />
        </FormField>
      </div>
      <SubmitButton pending={write.isPending}>
        {type ? "Save type" : "Add type"}
      </SubmitButton>
      {type && (
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel edit
        </Button>
      )}
    </form>
  );
}
export function ExamTypes({ onClose }: { onClose: () => void }) {
  const types = useExamTypes(),
    write = useExamWrite();
  const [edit, setEdit] = useState<ExamType>(),
    [remove, setRemove] = useState<ExamType>(),
    [page, setPage] = useState(1);
  const items = types.data ?? [];
  return (
    <ExamDialog
      title="Exam types"
      description="Create school-specific types. Deactivate a referenced type instead of deleting it."
      onClose={onClose}
    >
      <TypeForm
        key={edit?.id ?? "new"}
        type={edit}
        onDone={() => setEdit(undefined)}
      />
      {types.isError ? (
        <ErrorState error={types.error} retry={() => void types.refetch()} />
      ) : (
        <DataTable
          items={items.slice((page - 1) * 10, page * 10)}
          loading={types.isPending}
          emptyTitle="No exam types"
          emptyDescription="Add Midterm, Final or another type for your school."
          pagination={{
            page,
            pageSize: 10,
            total: items.length,
            onChange: setPage,
          }}
          columns={[
            { id: "name", header: "Type", cell: (type) => type.name },
            {
              id: "active",
              header: "Status",
              cell: (type) => (
                <Badge variant="outline">
                  {type.isActive ? "Active" : "Inactive"}
                </Badge>
              ),
            },
            {
              id: "actions",
              header: "Actions",
              cell: (type) => (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEdit(type)}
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
                          path: `/types/${type.id}/active`,
                          method: "PATCH",
                          body: { isActive: !type.isActive },
                        });
                        toast.success("Type status updated");
                      } catch {}
                    }}
                    loading={write.isPending}
                  >
                    {type.isActive ? "Deactivate" : "Activate"}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setRemove(type)}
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
        title="Delete exam type?"
        description={`Delete ${remove?.name ?? "this type"}? Types referenced by an exam cannot be deleted.`}
        confirmLabel="Delete type"
        pending={write.isPending}
        onConfirm={async () => {
          try {
            await write.mutateAsync({
              path: `/types/${remove!.id}`,
              method: "DELETE",
            });
            setRemove(undefined);
            setPage(1);
            toast.success("Exam type deleted");
          } catch {}
        }}
      />
    </ExamDialog>
  );
}
