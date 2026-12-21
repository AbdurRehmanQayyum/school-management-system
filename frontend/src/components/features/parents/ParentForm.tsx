"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { FormField } from "@/components/shared/FormField";
import { SelectField } from "@/components/shared/SelectField";
import { SubmitButton } from "@/components/shared/SubmitButton";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { Input } from "@/components/ui/input";
import { ApiError, applyFormErrors, errorMessage } from "@/lib/api-error";
import type { ParentCredentials } from "@/types/parents";
import { WorkDialog } from "@/components/features/homework/Shared";
import { useWorkWrite } from "@/components/features/homework/data";
import { useParentStudents } from "./data";
import { parentSchema } from "./validation";

export function ParentForm({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (credentials: ParentCredentials) => void;
}) {
  const students = useParentStudents(),
    write = useWorkWrite<ParentCredentials>("parents"),
    [search, setSearch] = useState("");
  const form = useForm<z.infer<typeof parentSchema>>({
    resolver: zodResolver(parentSchema),
    defaultValues: {
      studentId: "",
      username: "",
      displayName: "",
      initialPassword: "",
    },
  });
  const errors = form.formState.errors,
    needle = search.trim().toLowerCase();
  const visible = (students.data ?? []).filter(
    (student) =>
      student.id === form.watch("studentId") ||
      [student.name, student.admissionNo, String(student.rollNo ?? "")].some(
        (value) => value.toLowerCase().includes(needle),
      ),
  );
  return (
    <WorkDialog
      title="Create parent account"
      description="Link a parent to one student. Leave the initial password blank to generate a temporary credential."
      onClose={onClose}
    >
      {students.error ? (
        <ErrorState
          error={students.error}
          retry={() => void students.refetch()}
        />
      ) : students.isPending ? (
        <LoadingSkeleton />
      ) : (
        <form
          noValidate
          className="space-y-5"
          onSubmit={form.handleSubmit(async (values) => {
            try {
              const result = await write.mutateAsync({
                method: "POST",
                body: {
                  studentId: values.studentId,
                  username: values.username,
                  displayName: values.displayName,
                  ...(values.initialPassword
                    ? { initialPassword: values.initialPassword }
                    : {}),
                },
              });
              form.reset();
              write.reset();
              onCreated(result);
            } catch (error) {
              applyFormErrors(error, form.setError);
              if (
                error instanceof ApiError &&
                error.status === 400 &&
                (/username/i.test(error.message) ||
                  error.problem.errors?.username)
              )
                form.setError("username", {
                  message:
                    error.problem.errors?.username?.join(" ") ||
                    errorMessage(error),
                });
              form.setError("root", { message: errorMessage(error) });
            }
          })}
        >
          <FormField
            id="parent-student-search"
            label="Find student by name or roll"
          >
            <Input
              id="parent-student-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Name, roll or admission number"
            />
          </FormField>
          <FormField
            id="parent-student"
            label="Linked student"
            required
            error={errors.studentId?.message}
          >
            <SelectField
              id="parent-student"
              label="Linked student"
              value={form.watch("studentId")}
              onChange={(value) =>
                form.setValue("studentId", value, { shouldValidate: true })
              }
              options={visible.map((x) => ({
                value: x.id,
                label:
                  x.name +
                  " · " +
                  x.className +
                  " / " +
                  x.sectionName +
                  " · Roll " +
                  (x.rollNo ?? "—"),
              }))}
            />
          </FormField>
          {!visible.length && (
            <p role="status" className="text-sm text-muted-foreground">
              No students match this search.
            </p>
          )}
          <FormField
            id="parent-username"
            label="Username"
            required
            error={errors.username?.message}
          >
            <Input
              id="parent-username"
              autoComplete="off"
              maxLength={256}
              {...form.register("username")}
            />
          </FormField>
          <FormField
            id="parent-name"
            label="Display name"
            required
            error={errors.displayName?.message}
          >
            <Input
              id="parent-name"
              autoComplete="off"
              maxLength={200}
              {...form.register("displayName")}
            />
          </FormField>
          <FormField
            id="parent-password"
            label="Initial password (optional)"
            error={errors.initialPassword?.message}
          >
            <Input
              id="parent-password"
              type="password"
              autoComplete="new-password"
              {...form.register("initialPassword")}
            />
            <p className="mt-2 text-xs text-muted-foreground">
              At least 8 characters with a number, or leave blank to generate.
            </p>
          </FormField>
          {errors.root && (
            <p role="alert" className="text-sm text-destructive">
              {errors.root.message}
            </p>
          )}
          <div className="flex justify-end">
            <SubmitButton pending={write.isPending}>
              Create parent account
            </SubmitButton>
          </div>
        </form>
      )}
    </WorkDialog>
  );
}
