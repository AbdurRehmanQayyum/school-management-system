"use client";

import { useState } from "react";
import { useForm, Controller, type Path } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlus } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { FormField } from "@/components/shared/FormField";
import { SelectField } from "@/components/shared/SelectField";
import { SubmitButton } from "@/components/shared/SubmitButton";
import { useClasses } from "@/hooks/use-classes";
import { useSections } from "@/hooks/use-sections";
import { useStudentMutation } from "@/hooks/use-students";
import { studentSchema, type StudentValues } from "@/lib/validation";
import { applyFormErrors, errorMessage } from "@/lib/api-error";
import { toast } from "@/hooks/use-toast";
import type { StudentDetail } from "@/types/api";

export function StudentForm({
  campusId,
  admissionSuggestion,
  student,
  onClose,
}: {
  campusId: string;
  admissionSuggestion: string;
  student?: StudentDetail;
  onClose: () => void;
}) {
  const classes = useClasses(campusId);
  const mutation = useStudentMutation();
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const form = useForm<StudentValues>({
    resolver: zodResolver(studentSchema),
    defaultValues: {
      admissionNo: student?.admissionNo ?? admissionSuggestion,
      rollNo: student?.rollNo?.toString() ?? "",
      name: student?.name ?? "",
      fatherName: student?.fatherName ?? "",
      dateOfBirth: student?.dateOfBirth ?? "",
      gender:
        student?.gender === "F" ? "F" : student?.gender === "M" ? "M" : "",
      cnicBForm: student?.cnicBForm ?? "",
      mobile: student?.mobile ?? "",
      address: student?.address ?? "",
      classId: student?.classId ?? "",
      sectionId: student?.sectionId ?? "",
      monthlyDiscount: student?.monthlyDiscount ?? 0,
      photoUrl: student?.photoUrl ?? "",
    },
  });
  const classId = form.watch("classId");
  const sections = useSections(classId);
  const errors = form.formState.errors;
  function field(
    name: Path<StudentValues>,
    label: string,
    type = "text",
    required = false,
  ) {
    return (
      <FormField
        id={`student-${name}`}
        key={name}
        label={label}
        required={required}
        error={form.getFieldState(name, form.formState).error?.message}
      >
        <Input
          id={`student-${name}`}
          type={type}
          className="h-11"
          {...form.register(
            name,
            name === "monthlyDiscount" ? { valueAsNumber: true } : {},
          )}
        />
      </FormField>
    );
  }
  async function submit(values: StudentValues) {
    if (student?.dateOfBirth && !values.dateOfBirth) {
      form.setError("dateOfBirth", { message: "Choose a replacement date." });
      return;
    }
    if (student?.rollNo && !values.rollNo) {
      form.setError("rollNo", { message: "Choose a replacement roll number." });
      return;
    }
    setSaving(true);
    try {
      let photoUrl = values.photoUrl;
      if (file) {
        const data = new FormData();
        data.set("file", file);
        const response = await fetch("/api/upload", {
          method: "POST",
          body: data,
        });
        if (!response.ok) {
          const error = (await response.json()) as { title?: string };
          throw new Error(error.title ?? "Photo upload failed.");
        }
        const uploaded = (await response.json()) as { photoUrl: string };
        photoUrl = uploaded.photoUrl;
        // Retain a successfully uploaded photo if the subsequent save conflicts.
        form.setValue("photoUrl", photoUrl);
        setFile(null);
      }
      const data = {
        campusId,
        sectionId: values.sectionId,
        admissionNo: values.admissionNo,
        rollNo: values.rollNo ? Number(values.rollNo) : undefined,
        name: values.name,
        fatherName: values.fatherName,
        dateOfBirth: values.dateOfBirth || undefined,
        gender: values.gender || undefined,
        cnicBForm: values.cnicBForm,
        mobile: values.mobile,
        address: values.address,
        monthlyDiscount: values.monthlyDiscount,
        photoUrl: photoUrl || undefined,
      };
      if (student) {
        const { campusId: _campusId, ...changes } = data;
        void _campusId;
        await mutation.mutateAsync({
          action: "update",
          id: student.id,
          data: changes,
        });
      } else await mutation.mutateAsync({ action: "create", data });
      toast({
        title: student ? "Student details updated" : "Student admitted",
        description: `${values.name} has been saved to this campus.`,
      });
      onClose();
    } catch (error) {
      applyFormErrors(error, form.setError);
      toast({ title: errorMessage(error), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }
  return (
    <Dialog open onOpenChange={(value) => !value && !saving && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {student ? "Edit student details" : "Admit a student"}
          </DialogTitle>
          <DialogDescription>
            {student
              ? "Keep this student’s record up to date."
              : "Start a new student’s journey with the right details."}
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          onSubmit={form.handleSubmit(submit)}
          className="space-y-6"
        >
          <fieldset disabled={saving}>
            <legend className="mb-4 text-sm font-semibold text-primary">
              Admission & placement
            </legend>
            <div className="grid gap-4 sm:grid-cols-2">
              {field("admissionNo", "Admission number", "text", true)}
              {field("rollNo", "Roll number", "number")}
              <FormField
                id="student-classId"
                label="Class"
                required
                error={errors.classId?.message}
              >
                <Controller
                  name="classId"
                  control={form.control}
                  render={({ field: control }) => (
                    <SelectField
                      id="student-classId"
                      value={control.value}
                      onChange={(value) => {
                        control.onChange(value);
                        form.setValue("sectionId", "");
                      }}
                      placeholder={
                        classes.isPending
                          ? "Loading classes…"
                          : "Choose a class"
                      }
                      disabled={classes.isPending}
                      invalid={Boolean(errors.classId)}
                      options={(classes.data ?? []).map((item) => ({
                        value: item.id,
                        label: item.name,
                      }))}
                    />
                  )}
                />
              </FormField>
              <FormField
                id="student-sectionId"
                label="Section"
                required
                error={errors.sectionId?.message}
              >
                <Controller
                  name="sectionId"
                  control={form.control}
                  render={({ field: control }) => (
                    <SelectField
                      id="student-sectionId"
                      value={control.value}
                      onChange={control.onChange}
                      placeholder={
                        !classId
                          ? "Choose a class first"
                          : sections.isFetching
                            ? "Loading sections…"
                            : "Choose a section"
                      }
                      disabled={!classId || sections.isFetching}
                      invalid={Boolean(errors.sectionId)}
                      options={(sections.data ?? []).map((item) => ({
                        value: item.id,
                        label: `Section ${item.name}`,
                      }))}
                    />
                  )}
                />
              </FormField>
            </div>
            {!classes.isPending && classes.data?.length === 0 && (
              <p className="mt-3 text-sm text-muted-foreground">
                Add a class and section from Classes & sections before admitting
                students.
              </p>
            )}
            {sections.isError && (
              <p role="alert" className="mt-3 text-sm text-destructive">
                Sections could not be loaded. Re-select the class to try again.
              </p>
            )}
          </fieldset>
          <fieldset disabled={saving}>
            <legend className="mb-4 text-sm font-semibold text-primary">
              Personal details
            </legend>
            <div className="grid gap-4 sm:grid-cols-2">
              {field("name", "Student name", "text", true)}
              {field("fatherName", "Father’s name", "text", true)}
              {field("dateOfBirth", "Date of birth", "date")}
              <FormField
                id="student-gender"
                label="Gender"
                error={errors.gender?.message}
              >
                <Controller
                  name="gender"
                  control={form.control}
                  render={({ field: control }) => (
                    <RadioGroup
                      id="student-gender"
                      aria-label="Gender"
                      value={control.value}
                      onValueChange={control.onChange}
                      className="flex h-11 items-center gap-6"
                    >
                      <div className="flex items-center gap-2">
                        <RadioGroupItem value="M" id="gender-male" />
                        <Label htmlFor="gender-male">Male</Label>
                      </div>
                      <div className="flex items-center gap-2">
                        <RadioGroupItem value="F" id="gender-female" />
                        <Label htmlFor="gender-female">Female</Label>
                      </div>
                    </RadioGroup>
                  )}
                />
              </FormField>
              {field("cnicBForm", "B-Form / CNIC")}
              {field("mobile", "Mobile number", "tel")}
            </div>
            <div className="mt-4">
              <FormField
                id="student-address"
                label="Home address"
                error={errors.address?.message}
              >
                <Textarea
                  id="student-address"
                  rows={2}
                  {...form.register("address")}
                />
              </FormField>
            </div>
          </fieldset>
          <fieldset disabled={saving}>
            <legend className="mb-4 text-sm font-semibold text-primary">
              Additional information
            </legend>
            <div className="grid gap-4 sm:grid-cols-2">
              {field("monthlyDiscount", "Monthly discount (Rs.)", "number")}
              <FormField
                id="student-photo"
                label="Student photo"
                description="Optional · JPEG, PNG or WebP · up to 2 MB"
              >
                <div className="relative">
                  <Input
                    id="student-photo"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="h-11 text-sm file:mr-3 file:font-medium"
                    onChange={(event) => {
                      const selected = event.target.files?.[0];
                      if (selected && selected.size > 2 * 1024 * 1024) {
                        toast({
                          title: "Choose a photo smaller than 2 MB.",
                          variant: "destructive",
                        });
                        event.target.value = "";
                        setFile(null);
                        return;
                      }
                      setFile(selected ?? null);
                    }}
                  />
                </div>
                {file && (
                  <p className="flex items-center gap-1.5 text-sm text-primary">
                    <ImagePlus className="size-4" />
                    {file.name}
                  </p>
                )}
              </FormField>
            </div>
          </fieldset>
          <DialogFooter className="sticky -bottom-6 border-t bg-white py-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </Button>
            <SubmitButton pending={saving || mutation.isPending}>
              {student ? "Save changes" : "Admit student"}
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
