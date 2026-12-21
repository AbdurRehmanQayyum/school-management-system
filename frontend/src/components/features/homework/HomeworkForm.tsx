"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import type { Homework, HomeworkInput } from "@/types/homework";
import { FormField } from "@/components/shared/FormField";
import { SelectField } from "@/components/shared/SelectField";
import { SubmitButton } from "@/components/shared/SubmitButton";
import { ErrorState } from "@/components/shared/ErrorState";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { applyFormErrors, errorMessage } from "@/lib/api-error";
import { WorkDialog } from "./Shared";
import { homeworkSchema } from "./validation";
import { todayUTC } from "./format";
import { useWorkOptions, useWorkWrite } from "./data";

export function HomeworkForm({
  homework,
  onClose,
}: {
  homework?: Homework;
  onClose: () => void;
}) {
  const options = useWorkOptions(),
    write = useWorkWrite<Homework>("homework");
  const form = useForm<HomeworkInput>({
    resolver: zodResolver(homeworkSchema),
    defaultValues: homework ?? {
      classId: "",
      sectionId: "",
      subjectId: "",
      title: "",
      description: "",
      assignedDate: todayUTC(),
      dueDate: todayUTC(),
    },
  });
  const classId = form.watch("classId"),
    errors = form.formState.errors;
  return (
    <WorkDialog
      title={homework ? "Edit homework" : "Create homework"}
      description="Assign work to a class and section. The due date can match or follow the assigned date."
      onClose={onClose}
    >
      {options.error ? (
        <ErrorState
          error={options.error}
          retry={() => void options.refetch()}
        />
      ) : (
        <form
          noValidate
          className="space-y-5"
          onSubmit={form.handleSubmit(async (values) => {
            try {
              await write.mutateAsync({
                path: homework?.id,
                method: homework ? "PUT" : "POST",
                body: {
                  classId: values.classId,
                  sectionId: values.sectionId,
                  subjectId: values.subjectId,
                  title: values.title,
                  description: values.description,
                  assignedDate: values.assignedDate,
                  dueDate: values.dueDate,
                },
              });
              toast.success(homework ? "Homework updated" : "Homework created");
              onClose();
            } catch (error) {
              applyFormErrors(error, form.setError);
              form.setError("root", { message: errorMessage(error) });
            }
          })}
        >
          <FormField
            id="homework-class"
            label="Class"
            required
            error={errors.classId?.message}
          >
            <SelectField
              id="homework-class"
              label="Class"
              value={classId}
              disabled={options.isPending}
              onChange={(value) => {
                form.setValue("classId", value);
                form.setValue("sectionId", "");
                form.setValue("subjectId", "");
              }}
              options={(options.data?.classes ?? []).map((x) => ({
                value: x.id,
                label: x.name,
              }))}
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="homework-section"
              label="Section"
              required
              error={errors.sectionId?.message}
            >
              <SelectField
                id="homework-section"
                label="Section"
                value={form.watch("sectionId")}
                disabled={!classId}
                onChange={(value) =>
                  form.setValue("sectionId", value, { shouldValidate: true })
                }
                options={(options.data?.sections ?? [])
                  .filter((x) => x.classId === classId)
                  .map((x) => ({ value: x.id, label: x.name }))}
              />
            </FormField>
            <FormField
              id="homework-subject"
              label="Subject"
              required
              error={errors.subjectId?.message}
            >
              <SelectField
                id="homework-subject"
                label="Subject"
                value={form.watch("subjectId")}
                disabled={!classId}
                onChange={(value) =>
                  form.setValue("subjectId", value, { shouldValidate: true })
                }
                options={(options.data?.subjects ?? [])
                  .filter((x) => x.classId === classId)
                  .map((x) => ({ value: x.id, label: x.name }))}
              />
            </FormField>
          </div>
          <FormField
            id="homework-title"
            label="Title"
            required
            error={errors.title?.message}
          >
            <Input
              id="homework-title"
              maxLength={200}
              {...form.register("title")}
            />
          </FormField>
          <FormField
            id="homework-description"
            label="Description"
            required
            error={errors.description?.message}
          >
            <Textarea
              id="homework-description"
              rows={5}
              maxLength={2000}
              {...form.register("description")}
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            {(["assignedDate", "dueDate"] as const).map((field) => (
              <FormField
                key={field}
                id={"homework-" + field}
                label={field === "assignedDate" ? "Assigned date" : "Due date"}
                required
                error={errors[field]?.message}
              >
                <Input
                  id={"homework-" + field}
                  type="date"
                  {...form.register(field)}
                />
              </FormField>
            ))}
          </div>
          {errors.root && (
            <p role="alert" className="text-sm text-destructive">
              {errors.root.message}
            </p>
          )}
          <div className="flex justify-end">
            <SubmitButton pending={write.isPending || options.isPending}>
              Save homework
            </SubmitButton>
          </div>
        </form>
      )}
    </WorkDialog>
  );
}
