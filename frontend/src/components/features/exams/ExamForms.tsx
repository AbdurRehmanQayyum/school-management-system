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
import { applyFormErrors } from "@/lib/api-error";
import type { Exam, ExamSubject } from "@/types/exams";
import { examSchema, subjectSchema } from "./validation";
import { useExamTypes, useExamWrite } from "./data";
import { ExamDialog } from "./Shared";

export function ExamForm({
  exam,
  onClose,
}: {
  exam?: Exam;
  onClose: () => void;
}) {
  const types = useExamTypes(),
    write = useExamWrite();
  const form = useForm<z.infer<typeof examSchema>>({
    resolver: zodResolver(examSchema),
    defaultValues: {
      typeId: exam?.examTypeId ?? "",
      title: exam?.title ?? "",
      startDate: exam?.startDate ?? "",
      endDate: exam?.endDate ?? "",
    },
  });
  return (
    <ExamDialog
      title={exam ? "Edit exam" : "Create exam"}
      description="Configure an exam, then assign subjects and enter marks before publishing."
      onClose={onClose}
    >
      {types.isError ? (
        <ErrorState error={types.error} retry={() => void types.refetch()} />
      ) : (
        <form
          className="space-y-5"
          noValidate
          onSubmit={form.handleSubmit(async (values) => {
            try {
              await write.mutateAsync({
                path: exam ? `/${exam.id}` : "",
                method: exam ? "PUT" : "POST",
                body: { ...values, endDate: values.endDate || null },
              });
              toast.success(exam ? "Exam updated" : "Exam created");
              onClose();
            } catch (error) {
              applyFormErrors(error, form.setError);
            }
          })}
        >
          <FormField
            id="exam-type"
            label="Exam type"
            required
            error={form.formState.errors.typeId?.message}
          >
            <SelectField
              id="exam-type"
              label="Exam type"
              value={form.watch("typeId")}
              onChange={(value) =>
                form.setValue("typeId", value, { shouldValidate: true })
              }
              disabled={types.isPending}
              options={(types.data ?? [])
                .filter((type) => type.isActive || type.id === exam?.examTypeId)
                .map((type) => ({
                  value: type.id,
                  label: `${type.name}${type.isActive ? "" : " (inactive)"}`,
                }))}
            />
          </FormField>
          {types.data?.length === 0 && (
            <p role="status" className="text-sm text-muted-foreground">
              Create an exam type using the Types button first.
            </p>
          )}
          <FormField
            id="exam-title"
            label="Title"
            required
            error={form.formState.errors.title?.message}
          >
            <Input
              id="exam-title"
              maxLength={200}
              {...form.register("title")}
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="exam-start"
              label="Start date"
              required
              error={form.formState.errors.startDate?.message}
            >
              <Input
                id="exam-start"
                type="date"
                {...form.register("startDate")}
              />
            </FormField>
            <FormField
              id="exam-end"
              label="End date"
              error={form.formState.errors.endDate?.message}
            >
              <Input id="exam-end" type="date" {...form.register("endDate")} />
            </FormField>
          </div>
          <SubmitButton pending={write.isPending}>
            {exam ? "Save exam" : "Create exam"}
          </SubmitButton>
        </form>
      )}
    </ExamDialog>
  );
}
export function SubjectForm({
  subject,
  onClose,
}: {
  subject: ExamSubject;
  onClose: () => void;
}) {
  const write = useExamWrite();
  const form = useForm<z.infer<typeof subjectSchema>>({
    resolver: zodResolver(subjectSchema),
    defaultValues: {
      totalMarks: subject.totalMarks,
      passingMarks: subject.passingMarks,
      examDate: subject.examDate ?? "",
    },
  });
  return (
    <ExamDialog
      title={`Edit ${subject.subjectName}`}
      description="Totals and passing marks are specific to this exam and class."
      onClose={onClose}
    >
      <form
        className="space-y-5"
        noValidate
        onSubmit={form.handleSubmit(async (values) => {
          try {
            await write.mutateAsync({
              path: `/${subject.examId}/subjects/${subject.id}`,
              method: "PUT",
              body: { ...values, examDate: values.examDate || null },
            });
            toast.success("Subject updated");
            onClose();
          } catch (error) {
            applyFormErrors(error, form.setError);
          }
        })}
      >
        <FormField
          id="subject-total"
          label="Total marks"
          required
          error={form.formState.errors.totalMarks?.message}
        >
          <Input
            id="subject-total"
            type="number"
            min="1"
            step="1"
            {...form.register("totalMarks", { valueAsNumber: true })}
          />
        </FormField>
        <FormField
          id="subject-passing"
          label="Passing marks"
          required
          error={form.formState.errors.passingMarks?.message}
        >
          <Input
            id="subject-passing"
            type="number"
            min="1"
            step="1"
            {...form.register("passingMarks", { valueAsNumber: true })}
          />
        </FormField>
        <FormField
          id="subject-date"
          label="Exam date"
          error={form.formState.errors.examDate?.message}
        >
          <Input id="subject-date" type="date" {...form.register("examDate")} />
        </FormField>
        <SubmitButton pending={write.isPending}>Save subject</SubmitButton>
      </form>
    </ExamDialog>
  );
}
