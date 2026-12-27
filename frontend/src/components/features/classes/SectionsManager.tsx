"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/shared/FormField";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { ErrorState } from "@/components/shared/ErrorState";
import { useSections, useSectionMutation } from "@/hooks/use-sections";
import { sectionSchema, type SectionValues } from "@/lib/validation";
import { errorMessage, applyFormErrors } from "@/lib/api-error";
import { toast } from "@/hooks/use-toast";
import type { Class, Section } from "@/types/api";

export function SectionsManager({
  schoolClass,
  onClose,
}: {
  schoolClass: Class;
  onClose: () => void;
}) {
  const query = useSections(schoolClass.id);
  const mutation = useSectionMutation();
  const [editing, setEditing] = useState<Section | null>(null);
  const [deleting, setDeleting] = useState<Section | null>(null);
  const form = useForm<SectionValues>({
    resolver: zodResolver(sectionSchema),
    defaultValues: { name: "" },
  });
  async function submit(values: SectionValues) {
    try {
      await mutation.mutateAsync(
        editing
          ? { action: "update", id: editing.id, data: values }
          : { action: "create", data: { ...values, classId: schoolClass.id } },
      );
      toast({ title: editing ? "Section updated" : "Section added" });
      setEditing(null);
      form.reset({ name: "" });
    } catch (error) {
      applyFormErrors(error, form.setError);
      toast({ title: errorMessage(error), variant: "destructive" });
    }
  }
  return (
    <>
      <Dialog
        open
        onOpenChange={(value) => {
          if (!value && !mutation.isPending) onClose();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Sections · {schoolClass.name}</DialogTitle>
            <DialogDescription>
              Organize your class into sections. Enrolled students must be moved
              before a section can be deleted.
            </DialogDescription>
          </DialogHeader>
          {query.isPending ? (
            <LoadingSkeleton rows={2} />
          ) : query.isError ? (
            <ErrorState
              error={query.error}
              retry={() => void query.refetch()}
            />
          ) : (
            <div className="max-h-64 space-y-2 overflow-y-auto">
              {query.data.length === 0 && (
                <p className="rounded-lg bg-slate-50 p-4 text-sm text-muted-foreground">
                  No sections yet. Add your first section below.
                </p>
              )}
              {query.data.map((section) => (
                <div
                  key={section.id}
                  className="flex items-center justify-between rounded-lg border px-4 py-3"
                >
                  <span className="text-sm font-medium">
                    Section {section.name}
                  </span>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Rename section ${section.name}`}
                      disabled={mutation.isPending}
                      onClick={() => {
                        setEditing(section);
                        form.reset({ name: section.name });
                      }}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete section ${section.name}`}
                      className="text-destructive"
                      disabled={mutation.isPending}
                      onClick={() => setDeleting(section)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
          <form
            noValidate
            onSubmit={form.handleSubmit(submit)}
            className="space-y-3 border-t pt-5"
          >
            <FormField
              id="sectionName"
              label={editing ? "Rename section" : "New section name"}
              error={form.formState.errors.name?.message}
            >
              <div className="flex gap-2">
                <Input
                  id="sectionName"
                  placeholder="e.g. A"
                  className="h-11"
                  {...form.register("name")}
                />
                <Button
                  type="submit"
                  disabled={mutation.isPending}
                  loading={mutation.isPending}
                >
                  {!editing && <Plus className="size-4" />}
                  {mutation.isPending
                    ? "Saving…"
                    : editing
                      ? "Save"
                      : "Add section"}
                </Button>
              </div>
            </FormField>
            {editing && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setEditing(null);
                  form.reset({ name: "" });
                }}
              >
                Cancel rename
              </Button>
            )}
          </form>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(value) => !value && setDeleting(null)}
        title={`Delete section ${deleting?.name}?`}
        description="This permanently removes the section. Sections with enrolled students cannot be deleted."
        confirmLabel="Delete section"
        pending={mutation.isPending}
        onConfirm={async () => {
          if (!deleting) return;
          try {
            await mutation.mutateAsync({ action: "delete", id: deleting.id });
            toast({ title: "Section deleted" });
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
