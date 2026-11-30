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
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/shared/FormField";
import { SubmitButton } from "@/components/shared/SubmitButton";
import { useClassMutation } from "@/hooks/use-classes";
import { useToast } from "@/hooks/use-toast";
import { classSchema, type ClassValues } from "@/lib/validation";
import { applyFormErrors, errorMessage } from "@/lib/api-error";
import type { Class } from "@/types/api";

export function ClassForm({
  open,
  onOpenChange,
  campusId,
  schoolClass,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  campusId: string;
  schoolClass?: Class;
}) {
  const mutation = useClassMutation();
  const { toast } = useToast();
  const form = useForm<ClassValues>({
    resolver: zodResolver(classSchema),
    defaultValues: {
      name: schoolClass?.name ?? "",
      level: schoolClass?.level ?? 1,
    },
  });
  async function submit(values: ClassValues) {
    try {
      await mutation.mutateAsync(
        schoolClass
          ? { action: "update", id: schoolClass.id, data: values }
          : { action: "create", data: { ...values, campusId } },
      );
      toast({ title: schoolClass ? "Class updated" : "Class added" });
      onOpenChange(false);
    } catch (error) {
      applyFormErrors(error, form.setError);
      toast({ title: errorMessage(error), variant: "destructive" });
    }
  }
  return (
    <Dialog
      open={open}
      onOpenChange={mutation.isPending ? undefined : onOpenChange}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {schoolClass ? "Edit class" : "Add a class"}
          </DialogTitle>
          <DialogDescription>
            Give your class a name and its academic level.
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          onSubmit={form.handleSubmit(submit)}
          className="space-y-5"
        >
          <FormField
            id="className"
            label="Class name"
            required
            error={form.formState.errors.name?.message}
          >
            <Input
              id="className"
              placeholder="e.g. Class 6"
              className="h-11"
              {...form.register("name")}
            />
          </FormField>
          <FormField
            id="classLevel"
            label="Academic level"
            required
            error={form.formState.errors.level?.message}
            description="Use 0 for pre-primary, then 1–14 for academic levels."
          >
            <Input
              id="classLevel"
              type="number"
              min={0}
              max={14}
              className="h-11"
              {...form.register("level", { valueAsNumber: true })}
            />
          </FormField>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={mutation.isPending}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <SubmitButton pending={mutation.isPending}>
              {schoolClass ? "Save changes" : "Add class"}
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
