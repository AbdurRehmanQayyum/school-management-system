"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable } from "@/components/shared/DataTable";
import { ErrorState } from "@/components/shared/ErrorState";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { FormField } from "@/components/shared/FormField";
import { SubmitButton } from "@/components/shared/SubmitButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { applyFormErrors } from "@/lib/api-error";
import type { GradeScale } from "@/types/exams";
import { useGradeScale, useExamWrite } from "./data";
import { ExamDialog, GradeChip, useCanManageExams } from "./Shared";
import { gradeSchema, overlappingGrade } from "./validation";
import { percentLabel } from "./format";
function GradeForm({
  grade,
  grades,
  onClose,
}: {
  grade?: GradeScale;
  grades: GradeScale[];
  onClose: () => void;
}) {
  const write = useExamWrite();
  const form = useForm<z.infer<typeof gradeSchema>>({
    resolver: zodResolver(gradeSchema),
    defaultValues: {
      gradeName: grade?.gradeName ?? "",
      minPercent: grade?.minPercent ?? 0,
      maxPercent: grade?.maxPercent ?? 100,
      sortOrder: grade?.sortOrder ?? grades.length,
      remarks: grade?.remarks ?? "",
    },
  });
  const min = form.watch("minPercent"),
    max = form.watch("maxPercent"),
    conflict = overlappingGrade(min, max, grades, grade?.id);
  return (
    <ExamDialog
      title={grade ? "Edit grade" : "Add grade"}
      description="Inclusive percentage ranges cannot overlap. Published report cards update immediately."
      onClose={onClose}
    >
      <form
        noValidate
        className="space-y-5"
        onSubmit={form.handleSubmit(async (values) => {
          if (conflict) {
            form.setError("maxPercent", {
              message: `This range overlaps ${conflict.gradeName}. Endpoints are inclusive.`,
            });
            return;
          }
          try {
            await write.mutateAsync({
              path: grade ? `/grades/${grade.id}` : "/grades",
              method: grade ? "PUT" : "POST",
              body: { ...values, remarks: values.remarks || null },
            });
            toast.success(grade ? "Grade updated" : "Grade created");
            onClose();
          } catch (error) {
            applyFormErrors(error, form.setError);
          }
        })}
      >
        <FormField
          id="grade-name"
          label="Grade name"
          required
          error={form.formState.errors.gradeName?.message}
        >
          <Input
            id="grade-name"
            maxLength={50}
            {...form.register("gradeName")}
          />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="grade-min"
            label="Min %"
            required
            error={form.formState.errors.minPercent?.message}
          >
            <Input
              id="grade-min"
              type="number"
              min="0"
              max="100"
              step="0.01"
              {...form.register("minPercent", { valueAsNumber: true })}
            />
          </FormField>
          <FormField
            id="grade-max"
            label="Max %"
            required
            error={form.formState.errors.maxPercent?.message}
          >
            <Input
              id="grade-max"
              type="number"
              min="0"
              max="100"
              step="0.01"
              {...form.register("maxPercent", { valueAsNumber: true })}
            />
          </FormField>
        </div>
        {conflict && (
          <p role="alert" className="text-sm text-red-700">
            This range overlaps {conflict.gradeName}. Endpoints are inclusive.
          </p>
        )}
        <FormField
          id="grade-sort"
          label="Sort order"
          error={form.formState.errors.sortOrder?.message}
        >
          <Input
            id="grade-sort"
            type="number"
            step="1"
            {...form.register("sortOrder", { valueAsNumber: true })}
          />
        </FormField>
        <FormField
          id="grade-remarks"
          label="Remarks"
          error={form.formState.errors.remarks?.message}
        >
          <Textarea
            id="grade-remarks"
            maxLength={1000}
            {...form.register("remarks")}
          />
        </FormField>
        <SubmitButton pending={write.isPending}>
          {grade ? "Save grade" : "Create grade"}
        </SubmitButton>
      </form>
    </ExamDialog>
  );
}
export default function GradingPage() {
  const canWrite = useCanManageExams(),
    grades = useGradeScale(),
    write = useExamWrite();
  const [form, setForm] = useState<GradeScale | "new">(),
    [remove, setRemove] = useState<GradeScale>();
  return (
    <>
      <PageHeader
        eyebrow="Examinations"
        title="Grading"
        description="Set inclusive percentage ranges for your school. Report cards use the rounded percentage."
        action={
          canWrite && <Button onClick={() => setForm("new")}>Add grade</Button>
        }
      />
      <p className="mb-5 rounded-xl border bg-slate-50 p-4 text-sm leading-6 text-muted-foreground">
        Ranges cannot overlap, including their endpoints. Gaps are allowed and
        show “—”. Changing or deleting a grade updates all report cards.
      </p>
      {grades.error ? (
        <ErrorState error={grades.error} retry={() => void grades.refetch()} />
      ) : (
        <DataTable
          items={grades.data ?? []}
          loading={grades.isPending}
          emptyTitle="No grade scale configured"
          emptyDescription="Add grade ranges to display grades on published report cards."
          columns={[
            {
              id: "name",
              header: "Grade",
              cell: (grade) => <GradeChip grade={grade.gradeName} />,
            },
            {
              id: "min",
              header: "Min %",
              cell: (grade) => percentLabel(grade.minPercent),
            },
            {
              id: "max",
              header: "Max %",
              cell: (grade) => percentLabel(grade.maxPercent),
            },
            { id: "sort", header: "Sort", cell: (grade) => grade.sortOrder },
            {
              id: "remarks",
              header: "Remarks",
              cell: (grade) => grade.remarks || "—",
            },
            ...(canWrite
              ? [
                  {
                    id: "actions",
                    header: "Actions",
                    cell: (grade: GradeScale) => (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setForm(grade)}
                        >
                          Edit grade
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setRemove(grade)}
                        >
                          Delete grade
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
        <GradeForm
          grade={form === "new" ? undefined : form}
          grades={grades.data ?? []}
          onClose={() => setForm(undefined)}
        />
      )}
      <ConfirmDialog
        open={Boolean(remove)}
        onOpenChange={(open) => !open && setRemove(undefined)}
        title="Delete grade?"
        description={`Delete ${remove?.gradeName ?? "this grade"}? Published report cards will recompute immediately.`}
        confirmLabel="Delete grade"
        pending={write.isPending}
        onConfirm={async () => {
          try {
            await write.mutateAsync({
              path: `/grades/${remove!.id}`,
              method: "DELETE",
            });
            setRemove(undefined);
            toast.success("Grade deleted");
          } catch {}
        }}
      />
    </>
  );
}
