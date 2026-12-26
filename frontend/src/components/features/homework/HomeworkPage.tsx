"use client";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { canManageSchoolWork } from "@/components/features/attendance/roles";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { ErrorState } from "@/components/shared/ErrorState";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { SelectField } from "@/components/shared/SelectField";
import { FormField } from "@/components/shared/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import type { Homework, HomeworkFilters } from "@/types/homework";
import { useHomework, useWorkOptions, useWorkWrite } from "./data";
import { HomeworkForm } from "./HomeworkForm";
import { AccessDenied, WorkActions, WorkDate } from "./Shared";
import { homeworkBucket } from "./format";
import { homeworkRangeSchema } from "./validation";
import "./homework.css";

export function HomeworkPage() {
  const role = useSession().data?.user.role;
  const [from, setFrom] = useState(""),
    [to, setTo] = useState("");
  const [filters, setFilters] = useState<HomeworkFilters>({
      page: 1,
      pageSize: 20,
    }),
    [edit, setEdit] = useState<Homework | "new">(),
    [remove, setRemove] = useState<Homework>(),
    [rangeError, setRangeError] = useState("");
  const rows = useHomework(filters),
    options = useWorkOptions(),
    write = useWorkWrite("homework");
  if (!canManageSchoolWork(role)) return <AccessDenied />;
  const change = (patch: Partial<HomeworkFilters>) =>
    setFilters((previous) => ({ ...previous, ...patch, page: 1 }));
  const columns: Column<Homework>[] = [
    {
      id: "title",
      header: "Title",
      cell: (row) => (
        <div
          data-overdue={
            homeworkBucket(row.dueDate) === "Overdue" ? "true" : undefined
          }
          className={
            homeworkBucket(row.dueDate) === "Overdue"
              ? "rounded-lg bg-amber-50 p-2"
              : ""
          }
        >
          <strong>{row.title}</strong>
          {homeworkBucket(row.dueDate) === "Overdue" && (
            <Badge
              variant="outline"
              className="ml-2 border-amber-200 text-amber-800"
            >
              Overdue
            </Badge>
          )}
        </div>
      ),
    },
    {
      id: "class",
      header: "Class–Section",
      cell: (row) => (
        <span>
          {options.data?.classes.find((x) => x.id === row.classId)?.name ??
            "Class unavailable"}{" "}
          ·{" "}
          {options.data?.sections.find((x) => x.id === row.sectionId)?.name ??
            "Section unavailable"}
        </span>
      ),
    },
    {
      id: "subject",
      header: "Subject",
      cell: (row) =>
        options.data?.subjects.find((x) => x.id === row.subjectId)?.name ??
        "Subject unavailable",
    },
    {
      id: "assigned",
      header: "Assigned",
      cell: (row) => <WorkDate value={row.assignedDate} />,
    },
    {
      id: "due",
      header: "Due",
      cell: (row) => <WorkDate value={row.dueDate} />,
    },
    {
      id: "actions",
      header: "Actions",
      cell: (row) => (
        <WorkActions
          title={row.title}
          onEdit={() => setEdit(row)}
          onDelete={() => setRemove(row)}
        />
      ),
    },
  ];
  return (
    <>
      <PageHeader
        title="Homework"
        description="Assign work, set due dates and keep every class on track."
        action={<Button onClick={() => setEdit("new")}>Create homework</Button>}
      />
      <form
        noValidate
        className="mb-6 grid gap-4 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-3"
        onSubmit={(event) => {
          event.preventDefault();
          const result = homeworkRangeSchema.safeParse({
            from,
            to,
          });
          setRangeError(result.success ? "" : result.error.issues[0].message);
          if (result.success)
            change({ from: from || undefined, to: to || undefined });
        }}
      >
        <FormField id="homework-filter-class" label="Class">
          <SelectField
            id="homework-filter-class"
            label="Filter class"
            value={filters.classId ?? "ALL"}
            onChange={(value) =>
              change({
                classId: value === "ALL" ? undefined : value,
                sectionId: undefined,
                subjectId: undefined,
              })
            }
            options={[
              { value: "ALL", label: "All classes" },
              ...(options.data?.classes ?? []).map((x) => ({
                value: x.id,
                label: x.name,
              })),
            ]}
          />
        </FormField>
        <FormField id="homework-filter-section" label="Section">
          <SelectField
            id="homework-filter-section"
            label="Filter section"
            value={filters.sectionId ?? "ALL"}
            disabled={!filters.classId}
            onChange={(value) =>
              change({ sectionId: value === "ALL" ? undefined : value })
            }
            options={[
              { value: "ALL", label: "All sections" },
              ...(options.data?.sections ?? [])
                .filter((x) => x.classId === filters.classId)
                .map((x) => ({ value: x.id, label: x.name })),
            ]}
          />
        </FormField>
        <FormField id="homework-filter-subject" label="Subject">
          <SelectField
            id="homework-filter-subject"
            label="Filter subject"
            value={filters.subjectId ?? "ALL"}
            disabled={!filters.classId}
            onChange={(value) =>
              change({ subjectId: value === "ALL" ? undefined : value })
            }
            options={[
              { value: "ALL", label: "All subjects" },
              ...(options.data?.subjects ?? [])
                .filter((x) => x.classId === filters.classId)
                .map((x) => ({ value: x.id, label: x.name })),
            ]}
          />
        </FormField>
        <FormField id="homework-filter-from" label="From">
          <Input
            id="homework-filter-from"
            type="date"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
          />
        </FormField>
        <FormField id="homework-filter-to" label="To" error={rangeError}>
          <Input
            id="homework-filter-to"
            type="date"
            value={to}
            onChange={(event) => setTo(event.target.value)}
          />
        </FormField>
        <Button variant="outline" className="self-end" type="submit">
          Apply dates
        </Button>
      </form>
      {rows.error || options.error ? (
        <ErrorState
          error={rows.error ?? options.error}
          retry={() => {
            void rows.refetch();
            void options.refetch();
          }}
        />
      ) : (
        <div className="homework-table">
          <DataTable
            items={rows.data?.items ?? []}
            columns={columns}
            loading={rows.isPending || options.isPending}
            emptyTitle="No homework assigned"
            emptyDescription="Choose another range or assign the first piece of work."
            pagination={{
              page: filters.page,
              pageSize: filters.pageSize,
              total: rows.data?.total ?? 0,
              onChange: (page) =>
                setFilters((previous) => ({ ...previous, page })),
            }}
          />
        </div>
      )}
      {edit && (
        <HomeworkForm
          homework={edit === "new" ? undefined : edit}
          onClose={() => setEdit(undefined)}
        />
      )}
      <ConfirmDialog
        open={!!remove}
        onOpenChange={(open) => !open && setRemove(undefined)}
        title="Delete homework?"
        description={
          "Delete " +
          (remove?.title ?? "this assignment") +
          "? It will disappear from the parent portal."
        }
        confirmLabel="Delete homework"
        pending={write.isPending}
        onConfirm={async () => {
          try {
            await write.mutateAsync({ path: remove!.id, method: "DELETE" });
            toast.success("Homework deleted");
            setRemove(undefined);
            change({});
          } catch {}
        }}
      />
    </>
  );
}
