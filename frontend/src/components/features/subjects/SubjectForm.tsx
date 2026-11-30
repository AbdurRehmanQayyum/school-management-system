"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/shared/FormField";
import { SubmitButton } from "@/components/shared/SubmitButton";
import { useSubjectMutation } from "@/hooks/use-subjects";
import { subjectSchema, type SubjectValues } from "@/lib/validation";
import { applyFormErrors, errorMessage } from "@/lib/api-error";
import { toast } from "@/hooks/use-toast";
import type { Subject } from "@/types/api";

export function SubjectForm({
  classId,
  subject,
  onClose,
}: {
  classId: string;
  subject?: Subject;
  onClose: () => void;
}) {
  const mutation = useSubjectMutation();
  const form = useForm<SubjectValues>({
    resolver: zodResolver(subjectSchema),
    defaultValues: { name: subject?.name ?? "" },
  });
  async function submit(values: SubjectValues) {
    try {
      await mutation.mutateAsync(
        subject
          ? { action: "update", id: subject.id, data: values }
          : { action: "create", data: { ...values, classId } },
      );
      toast({ title: subject ? "Subject updated" : "Subject added" });
      onClose();
    } catch (error) {
      applyFormErrors(error, form.setError);
      toast({ title: errorMessage(error), variant: "destructive" });
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(value) => !value && !mutation.isPending && onClose()}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {subject ? "Edit subject" : "Add a subject"}
          </DialogTitle>
          <DialogDescription>
            Subjects are unique within each class.
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          onSubmit={form.handleSubmit(submit)}
          className="space-y-5"
        >
          <FormField
            id="subjectName"
            label="Subject name"
            required
            error={form.formState.errors.name?.message}
          >
            <Input
              id="subjectName"
              placeholder="e.g. English"
              className="h-11"
              {...form.register("name")}
            />
          </FormField>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={mutation.isPending}
            >
              Cancel
            </Button>
            <SubmitButton pending={mutation.isPending}>
              {subject ? "Save changes" : "Add subject"}
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
