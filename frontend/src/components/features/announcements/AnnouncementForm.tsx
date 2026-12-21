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
import { Textarea } from "@/components/ui/textarea";
import { applyFormErrors, errorMessage } from "@/lib/api-error";
import type { Announcement } from "@/types/homework";
import {
  useWorkOptions,
  useWorkWrite,
} from "@/components/features/homework/data";
import { WorkDialog } from "@/components/features/homework/Shared";
import { announcementSchema } from "./validation";

export function AnnouncementForm({
  announcement,
  onClose,
}: {
  announcement?: Announcement;
  onClose: () => void;
}) {
  const options = useWorkOptions(),
    write = useWorkWrite<Announcement>("announcements");
  const form = useForm<z.infer<typeof announcementSchema>>({
    resolver: zodResolver(announcementSchema),
    defaultValues: {
      title: announcement?.title ?? "",
      body: announcement?.body ?? "",
      classId: announcement?.classId ?? "SCHOOL",
    },
  });
  const errors = form.formState.errors;
  return (
    <WorkDialog
      title={announcement ? "Edit announcement" : "Create announcement"}
      description={
        announcement
          ? "Update this notice. Its original publication date is preserved."
          : "Publish a notice now for the whole school or one class."
      }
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
                path: announcement?.id,
                method: announcement ? "PUT" : "POST",
                body: {
                  ...values,
                  classId: values.classId === "SCHOOL" ? null : values.classId,
                },
              });
              toast.success(
                announcement
                  ? "Announcement updated"
                  : "Announcement published",
              );
              onClose();
            } catch (error) {
              applyFormErrors(error, form.setError);
              form.setError("root", { message: errorMessage(error) });
            }
          })}
        >
          <FormField
            id="announcement-title"
            label="Title"
            required
            error={errors.title?.message}
          >
            <Input
              id="announcement-title"
              maxLength={200}
              {...form.register("title")}
            />
          </FormField>
          <FormField
            id="announcement-body"
            label="Body"
            required
            error={errors.body?.message}
          >
            <Textarea
              id="announcement-body"
              rows={7}
              maxLength={4000}
              {...form.register("body")}
            />
          </FormField>
          <FormField
            id="announcement-class"
            label="Scope"
            error={errors.classId?.message}
          >
            <SelectField
              id="announcement-class"
              label="Announcement scope"
              value={form.watch("classId")}
              disabled={options.isPending}
              onChange={(value) => form.setValue("classId", value)}
              options={[
                { value: "SCHOOL", label: "Whole school" },
                ...(options.data?.classes ?? []).map((x) => ({
                  value: x.id,
                  label: x.name,
                })),
              ]}
            />
          </FormField>
          {errors.root && (
            <p role="alert" className="text-sm text-destructive">
              {errors.root.message}
            </p>
          )}
          <div className="flex justify-end">
            <SubmitButton pending={write.isPending || options.isPending}>
              Save announcement
            </SubmitButton>
          </div>
        </form>
      )}
    </WorkDialog>
  );
}
