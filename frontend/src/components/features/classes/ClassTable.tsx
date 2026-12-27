"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2, School, LayoutGrid } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/shared/DataTable";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import { ErrorState } from "@/components/shared/ErrorState";
import { useClasses, useClassMutation } from "@/hooks/use-classes";
import { useActiveCampus } from "@/lib/campus-context";
import { errorMessage } from "@/lib/api-error";
import { toast } from "@/hooks/use-toast";
import { ClassForm } from "./ClassForm";
import { SectionsManager } from "./SectionsManager";
import type { ClassSummary } from "@/types/api";

export function ClassTable() {
  const { campusId } = useActiveCampus();
  const query = useClasses(campusId);
  const mutation = useClassMutation();
  const [form, setForm] = useState<ClassSummary | "new" | null>(null);
  const [sections, setSections] = useState<ClassSummary | null>(null);
  const [deleting, setDeleting] = useState<ClassSummary | null>(null);
  const add = (
    <Button disabled={!campusId} onClick={() => setForm("new")}>
      <Plus className="size-4" />
      Add class
    </Button>
  );
  return (
    <>
      <PageHeader
        title="Classes & sections"
        description="A clear structure for every classroom in your campus."
        action={add}
      />
      {query.isError ? (
        <ErrorState error={query.error} retry={() => void query.refetch()} />
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">
                {query.data?.length ?? 0}
              </span>{" "}
              classes in this campus
            </p>
            <p className="text-sm text-muted-foreground">
              Student counts include active enrollments.
            </p>
          </div>
          <DataTable
            items={query.data ?? []}
            loading={query.isPending}
            emptyTitle="Build your first classroom"
            emptyDescription="Add a class, then create its sections to start enrolling students."
            emptyAction={add}
            columns={[
              {
                id: "name",
                header: "Class",
                cell: (row) => (
                  <div className="flex items-center gap-3">
                    <span className="rounded-xl bg-secondary p-2.5 text-primary">
                      <School className="size-5" />
                    </span>
                    <span className="font-semibold" title={row.name}>
                      {row.name}
                    </span>
                  </div>
                ),
              },
              {
                id: "level",
                header: "Academic level",
                cell: (row) => (
                  <span className="text-muted-foreground">
                    Level {row.level}
                  </span>
                ),
              },
              {
                id: "sections",
                header: "Sections",
                cell: (row) => (
                  <div className="flex flex-wrap gap-1.5">
                    {row.sections.length ? (
                      row.sections.map((section) => (
                        <Badge
                          key={section.id}
                          variant="secondary"
                          className="rounded-md font-medium"
                        >
                          {section.name}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-muted-foreground">No sections</span>
                    )}
                  </div>
                ),
              },
              {
                id: "students",
                header: "Active students",
                cell: (row) => (
                  <span className="font-medium tabular-nums">
                    {row.studentCount}
                  </span>
                ),
              },
              {
                id: "actions",
                header: "Actions",
                className: "text-right",
                cell: (row) => (
                  <div className="flex items-center justify-end gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSections(row)}
                    >
                      <LayoutGrid className="size-3.5" />
                      Sections
                    </Button>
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
                      className="text-muted-foreground hover:text-destructive"
                      onClick={() => setDeleting(row)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                ),
              },
            ]}
          />
        </>
      )}
      {form && (
        <ClassForm
          key={form === "new" ? `new-${campusId}` : form.id}
          open
          onOpenChange={(value) => !value && setForm(null)}
          campusId={campusId}
          schoolClass={form === "new" ? undefined : form}
        />
      )}
      {sections && (
        <SectionsManager
          key={sections.id}
          schoolClass={sections}
          onClose={() => setSections(null)}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(value) => !value && setDeleting(null)}
        title={`Delete ${deleting?.name}?`}
        description="This removes the class and its sections and subjects. Classes with enrolled students cannot be deleted."
        confirmLabel="Delete class"
        pending={mutation.isPending}
        onConfirm={async () => {
          if (!deleting) return;
          try {
            await mutation.mutateAsync({ action: "delete", id: deleting.id });
            toast({ title: "Class deleted" });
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
