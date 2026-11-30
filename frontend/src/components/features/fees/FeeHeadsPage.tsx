"use client";
import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/shared/DataTable";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { ErrorState } from "@/components/shared/ErrorState";
import { FormField } from "@/components/shared/FormField";
import { PageHeader } from "@/components/shared/PageHeader";
import { SelectField } from "@/components/shared/SelectField";
import { SubmitButton } from "@/components/shared/SubmitButton";
import { toast } from "@/hooks/use-toast";
import { useFeeHeads, useFeeMutation, useFeeClasses } from "@/hooks/use-fees";
import { applyFormErrors, errorMessage } from "@/lib/api-error";
import { feeHeadSchema, type FeeHeadValues } from "@/lib/fees/validation";
import { money } from "@/lib/fees/money";
import {
  ClassSelect,
  FeeDialog,
  FeeFilters,
  FilterField,
  FrequencyBadge,
  useFeePermission,
} from "./FeesShared";
import type { FeeHead } from "@/types/fees";

export function FeeHeadsPage() {
  const allowed = useFeePermission();
  const [active, setActive] = useState("ALL");
  const [page, setPage] = useState(1);
  const query = useFeeHeads({
    isActive: active === "ALL" ? undefined : active,
    page,
    pageSize: 20,
  });
  const classes = useFeeClasses();
  const mutation = useFeeMutation();
  const [editing, setEditing] = useState<FeeHead | "new" | null>(null);
  const [deleting, setDeleting] = useState<FeeHead | null>(null);
  const add = allowed ? (
    <Button onClick={() => setEditing("new")}>
      <Plus className="size-4" />
      Add fee head
    </Button>
  ) : undefined;
  return (
    <>
      <PageHeader
        eyebrow="School-wide fees"
        title="Fee heads"
        description="Define the charges that make up your school's fee plans."
        action={add}
      />
      <FeeFilters>
        <FilterField label="Active status">
          <SelectField
            label="Filter fee heads by active status"
            value={active}
            onChange={(value) => {
              setActive(value);
              setPage(1);
            }}
            options={[
              { value: "ALL", label: "All statuses" },
              { value: "true", label: "Active" },
              { value: "false", label: "Inactive" },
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
          emptyTitle="Create your first fee head"
          emptyDescription="Start with tuition, admission or another charge for your school."
          emptyAction={add}
          pagination={{
            page,
            pageSize: 20,
            total: query.data?.total ?? 0,
            onChange: setPage,
          }}
          columns={[
            {
              id: "name",
              header: "Name",
              cell: (row) => <span className="font-semibold">{row.name}</span>,
            },
            {
              id: "code",
              header: "Code",
              cell: (row) => <code>{row.code}</code>,
            },
            {
              id: "class",
              header: "Class",
              cell: (row) =>
                row.classId
                  ? (classes.data?.find((item) => item.id === row.classId)
                      ?.name ?? "Loading class…")
                  : "All classes",
            },
            {
              id: "amount",
              header: "Amount",
              cell: (row) => money(row.amount),
            },
            {
              id: "frequency",
              header: "Frequency",
              cell: (row) => <FrequencyBadge frequency={row.frequency} />,
            },
            {
              id: "active",
              header: "Active",
              cell: (row) =>
                !allowed ? (
                  row.isActive ? (
                    "Active"
                  ) : (
                    "Inactive"
                  )
                ) : (
                  <button
                    type="button"
                    role="switch"
                    aria-label={`Active status for ${row.name}`}
                    aria-checked={row.isActive}
                    disabled={!allowed || mutation.isPending}
                    className={`relative h-6 w-11 rounded-full transition-colors disabled:opacity-60 ${row.isActive ? "bg-primary" : "bg-slate-300"}`}
                    onClick={async () => {
                      try {
                        await mutation.mutateAsync({
                          action: "head-active",
                          id: row.id,
                          data: { isActive: !row.isActive },
                        });
                        toast({
                          title: row.isActive
                            ? "Fee head deactivated"
                            : "Fee head activated",
                        });
                      } catch (error) {
                        toast({
                          title: errorMessage(error),
                          variant: "destructive",
                        });
                      }
                    }}
                  >
                    <span
                      className={`absolute top-0.5 size-5 rounded-full bg-white transition-all ${row.isActive ? "left-5" : "left-0.5"}`}
                    />
                  </button>
                ),
            },
            {
              id: "actions",
              header: "Actions",
              cell: (row) =>
                allowed ? (
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Edit ${row.name}`}
                      onClick={() => setEditing(row)}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${row.name}`}
                      onClick={() => setDeleting(row)}
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </div>
                ) : (
                  "—"
                ),
            },
          ]}
        />
      )}
      {editing && (
        <FeeHeadForm
          head={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.name}?`}
        description="Fee heads in use by plans or historical bills cannot be deleted. You can deactivate them instead."
        confirmLabel="Delete fee head"
        pending={mutation.isPending}
        onConfirm={async () => {
          if (!deleting) return;
          try {
            await mutation.mutateAsync({
              action: "head-delete",
              id: deleting.id,
            });
            toast({ title: "Fee head deleted" });
            setPage(1);
            setDeleting(null);
          } catch (error) {
            toast({ title: errorMessage(error), variant: "destructive" });
            setDeleting(null);
          }
        }}
      />
    </>
  );
}
function FeeHeadForm({
  head,
  onClose,
}: {
  head?: FeeHead;
  onClose: () => void;
}) {
  const mutation = useFeeMutation();
  const form = useForm<FeeHeadValues>({
    resolver: zodResolver(feeHeadSchema),
    defaultValues: {
      name: head?.name ?? "",
      code: head?.code ?? "",
      classId: head?.classId ?? "",
      amount: head?.amount ?? 0,
      frequency: head?.frequency ?? "MONTHLY",
      isActive: head?.isActive ?? true,
    },
  });
  const errors = form.formState.errors;
  return (
    <FeeDialog
      title={head ? "Edit fee head" : "Add fee head"}
      description="Amounts are in PKR. Existing bills keep their original snapshots."
      onClose={onClose}
      pending={mutation.isPending}
    >
      <form
        noValidate
        className="space-y-5"
        onSubmit={form.handleSubmit(async (values) => {
          try {
            const data = { ...values, classId: values.classId || null };
            await mutation.mutateAsync(
              head
                ? { action: "head-update", id: head.id, data }
                : { action: "head-create", data },
            );
            toast({ title: head ? "Fee head updated" : "Fee head created" });
            onClose();
          } catch (error) {
            applyFormErrors(error, form.setError);
            toast({ title: errorMessage(error), variant: "destructive" });
          }
        })}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="fee-name"
            label="Name"
            required
            error={errors.name?.message}
          >
            <Input id="fee-name" {...form.register("name")} />
          </FormField>
          <FormField
            id="fee-code"
            label="Code"
            required
            error={errors.code?.message}
          >
            <Input id="fee-code" {...form.register("code")} />
          </FormField>
          <FormField id="fee-class" label="Class">
            <Controller
              name="classId"
              control={form.control}
              render={({ field }) => (
                <ClassSelect
                  id="fee-class"
                  label="Fee head class"
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
          </FormField>
          <FormField
            id="fee-amount"
            label="Amount (PKR)"
            required
            error={errors.amount?.message}
          >
            <Input
              id="fee-amount"
              type="number"
              min="0"
              step="0.01"
              {...form.register("amount", { valueAsNumber: true })}
            />
          </FormField>
          <FormField id="fee-frequency" label="Frequency">
            <Controller
              name="frequency"
              control={form.control}
              render={({ field }) => (
                <SelectField
                  id="fee-frequency"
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
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" {...form.register("isActive")} />
            Active fee head
          </label>
        </div>
        <div className="flex justify-end gap-3 border-t pt-4">
          <Button
            type="button"
            variant="outline"
            disabled={mutation.isPending}
            onClick={onClose}
          >
            Cancel
          </Button>
          <SubmitButton pending={mutation.isPending}>
            {head ? "Save changes" : "Create fee head"}
          </SubmitButton>
        </div>
      </form>
    </FeeDialog>
  );
}
