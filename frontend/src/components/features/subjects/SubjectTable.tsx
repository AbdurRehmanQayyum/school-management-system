"use client";

import { useState } from "react";
import { BookOpen, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/shared/SelectField";
import { DataTable } from "@/components/shared/DataTable";
import { PageHeader } from "@/components/shared/PageHeader";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { ErrorState } from "@/components/shared/ErrorState";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { useClasses } from "@/hooks/use-classes";
import { useSubjects, useSubjectMutation } from "@/hooks/use-subjects";
import { useActiveCampus } from "@/lib/campus-context";
import { toast } from "@/hooks/use-toast";
import { errorMessage } from "@/lib/api-error";
import { SubjectForm } from "./SubjectForm";
import type { Subject } from "@/types/api";
import Link from "next/link";

export function SubjectTable() {
  const { campusId } = useActiveCampus();
  const classes = useClasses(campusId);
  const [selected, setSelected] = useState("");
  const classId = classes.data?.some((item) => item.id === selected)
    ? selected
    : (classes.data?.[0]?.id ?? "");
  const query = useSubjects(classId);
  const mutation = useSubjectMutation();
  const [form, setForm] = useState<Subject | "new" | null>(null);
  const [deleting, setDeleting] = useState<Subject | null>(null);
  const add = (
    <Button onClick={() => setForm("new")} disabled={!classId}>
      <Plus className="size-4" />
      Add subject
    </Button>
  );
  return (
    <>
      <PageHeader
        title="Subjects"
        description="Shape a balanced curriculum, one class at a time."
        action={add}
      />
      {classes.isPending ? (
        <LoadingSkeleton />
      ) : classes.isError ? (
        <ErrorState
          error={classes.error}
          retry={() => void classes.refetch()}
        />
      ) : !classId ? (
        <div className="rounded-xl border bg-white">
          <EmptyState
            title="Start with a class"
            description="Add your first class before assigning its subjects."
            action={
              <Button asChild>
                <Link href="/dashboard/classes">Manage classes</Link>
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <div className="mb-5 flex items-end gap-4">
            <div className="w-full max-w-xs">
              <label
                htmlFor="subjectClass"
                className="mb-2 block text-sm font-medium"
              >
                Class
              </label>
              <SelectField
                id="subjectClass"
                value={classId}
                onChange={setSelected}
                options={classes.data.map((item) => ({
                  value: item.id,
                  label: item.name,
                }))}
              />
            </div>
            <p className="hidden pb-3 text-sm text-muted-foreground sm:block">
              {query.data?.length ?? 0} subjects
            </p>
          </div>
          {query.isError ? (
            <ErrorState
              error={query.error}
              retry={() => void query.refetch()}
            />
          ) : (
            <DataTable
              loading={query.isPending}
              items={query.data ?? []}
              emptyTitle="Every curriculum starts somewhere"
              emptyDescription="Add the subjects taught in this class."
              emptyAction={add}
              columns={[
                {
                  id: "name",
                  header: "Subject",
                  cell: (row) => (
                    <div className="flex items-center gap-3">
                      <span className="rounded-xl bg-secondary p-2.5 text-primary">
                        <BookOpen className="size-5" />
                      </span>
                      <span className="font-medium" title={row.name}>
                        {row.name}
                      </span>
                    </div>
                  ),
                },
                {
                  id: "class",
                  header: "Class",
                  cell: () => (
                    <span className="text-muted-foreground">
                      {classes.data.find((item) => item.id === classId)?.name}
                    </span>
                  ),
                },
                {
                  id: "actions",
                  header: "Actions",
                  className: "text-right",
                  cell: (row) => (
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${row.name}`}
                        onClick={() => setForm(row)}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete ${row.name}`}
                        onClick={() => setDeleting(row)}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  ),
                },
              ]}
            />
          )}
        </>
      )}
      {form && (
        <SubjectForm
          key={form === "new" ? `new-${classId}` : form.id}
          classId={classId}
          subject={form === "new" ? undefined : form}
          onClose={() => setForm(null)}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(value) => !value && setDeleting(null)}
        title={`Delete ${deleting?.name}?`}
        description="This permanently removes this subject and its related records."
        confirmLabel="Delete subject"
        pending={mutation.isPending}
        onConfirm={async () => {
          if (!deleting) return;
          try {
            await mutation.mutateAsync({ action: "delete", id: deleting.id });
            toast({ title: "Subject deleted" });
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
