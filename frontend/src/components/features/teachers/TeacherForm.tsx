"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { FormField } from "@/components/shared/FormField";
import { SubmitButton } from "@/components/shared/SubmitButton";
import { Input } from "@/components/ui/input";
import { WorkDialog } from "@/components/features/homework/Shared";
import { applyFormErrors, errorMessage } from "@/lib/api-error";
import type { Teacher } from "@/types/teachers";
import { useTeacherWrite } from "./data";
export const teacherSchema = z.object({
  name: z.string().trim().min(1, "Enter a name.").max(200),
  fatherName: z.string().max(200),
  phone: z.string().max(20),
  email: z.union([z.email().max(200), z.literal("")]),
  designation: z.string().max(100),
  qualification: z.string().max(200),
  joiningDate: z.union([z.iso.date(), z.literal("")]),
  salary: z
    .string()
    .refine(
      (s) => !s || /^\d{1,16}(\.\d{1,2})?$/.test(s),
      "Enter a nonnegative salary with at most two decimal places.",
    ),
  isActive: z.boolean(),
});
type Values = z.infer<typeof teacherSchema>;
export function TeacherForm({
  teacher,
  onClose,
}: {
  teacher?: Teacher;
  onClose: () => void;
}) {
  const write = useTeacherWrite<Teacher>(),
    form = useForm<Values>({
      resolver: zodResolver(teacherSchema),
      defaultValues: {
        name: teacher?.name ?? "",
        fatherName: teacher?.fatherName ?? "",
        phone: teacher?.phone ?? "",
        email: teacher?.email ?? "",
        designation: teacher?.designation ?? "",
        qualification: teacher?.qualification ?? "",
        joiningDate: teacher?.joiningDate ?? "",
        salary: teacher?.salary?.toString() ?? "",
        isActive: teacher?.isActive ?? true,
      },
    });
  return (
    <WorkDialog
      title={teacher ? "Edit teacher" : "Create teacher"}
      description="Keep profile and contact details up to date. Salary is informational only."
      onClose={onClose}
    >
      <form
        className="space-y-5"
        noValidate
        onSubmit={form.handleSubmit(async (values) => {
          try {
            await write.mutateAsync({
              path: teacher ? "/" + teacher.id : "",
              method: teacher ? "PUT" : "POST",
              body: {
                ...values,
                fatherName: values.fatherName || null,
                phone: values.phone || null,
                email: values.email || null,
                designation: values.designation || null,
                qualification: values.qualification || null,
                joiningDate: values.joiningDate || null,
                salary: values.salary ? Number(values.salary) : null,
              },
            });
            toast.success(teacher ? "Teacher updated" : "Teacher created");
            onClose();
          } catch (e) {
            applyFormErrors(e, form.setError);
            form.setError("root", { message: errorMessage(e) });
          }
        })}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {(
            [
              ["name", "Name", 200],
              ["fatherName", "Father name", 200],
              ["phone", "Phone", 20],
              ["email", "Email", 200],
              ["designation", "Designation", 100],
              ["qualification", "Qualification", 200],
              ["joiningDate", "Joining date", undefined],
              ["salary", "Salary (Rs)", undefined],
            ] as const
          ).map(([key, label, max]) => (
            <FormField
              key={key}
              id={"teacher-" + key}
              label={label}
              required={key === "name"}
              error={form.formState.errors[key]?.message}
            >
              <Input
                id={"teacher-" + key}
                type={
                  key === "joiningDate"
                    ? "date"
                    : key === "email"
                      ? "email"
                      : "text"
                }
                inputMode={key === "salary" ? "decimal" : undefined}
                maxLength={max}
                {...form.register(key)}
              />
            </FormField>
          ))}
        </div>
        <label className="flex min-h-11 items-center gap-3">
          <input type="checkbox" {...form.register("isActive")} />
          Active
        </label>
        {form.formState.errors.root && (
          <p role="alert" className="text-destructive">
            {form.formState.errors.root.message}
          </p>
        )}
        <SubmitButton pending={write.isPending}>Save teacher</SubmitButton>
      </form>
    </WorkDialog>
  );
}
