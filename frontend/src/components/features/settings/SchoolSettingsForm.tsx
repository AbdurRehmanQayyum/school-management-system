"use client";

import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm, type Path } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, Landmark, ReceiptText, Save } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/shared/FormField";
import { SubmitButton } from "@/components/shared/SubmitButton";
import { PageHeader } from "@/components/shared/PageHeader";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { ErrorState } from "@/components/shared/ErrorState";
import { browserApi } from "@/lib/api-browser";
import { queryKeys } from "@/lib/queries";
import { settingsSchema, type SettingsValues } from "@/lib/validation";
import { applyFormErrors, errorMessage } from "@/lib/api-error";
import { toast } from "@/hooks/use-toast";
import type { SchoolSettings } from "@/types/api";

export function SchoolSettingsForm() {
  const query = useQuery({
    queryKey: queryKeys.settings,
    queryFn: ({ signal }) =>
      browserApi<SchoolSettings>("/settings", { signal }),
  });
  return (
    <>
      <PageHeader
        title="School settings"
        description="The details and defaults that keep your school running smoothly."
      />
      {query.isPending ? (
        <LoadingSkeleton rows={7} />
      ) : query.isError ? (
        <ErrorState error={query.error} retry={() => void query.refetch()} />
      ) : (
        <SettingsEditor key={query.data.id} settings={query.data} />
      )}
    </>
  );
}
function SettingsEditor({ settings }: { settings: SchoolSettings }) {
  const router = useRouter();
  const client = useQueryClient();
  const form = useForm<SettingsValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      name: settings.name,
      phone: settings.phone ?? "",
      address: settings.address ?? "",
      feeDueDay: settings.feeDueDay,
      lateFine: settings.lateFine,
      passingPercentage: settings.passingPercentage,
      bankName: settings.bankName ?? "",
      accountTitle: settings.accountTitle ?? "",
      accountNumber: settings.accountNumber ?? "",
    },
  });
  const mutation = useMutation({
    mutationFn: (values: SettingsValues) =>
      browserApi<SchoolSettings>("/settings", {
        method: "PATCH",
        body: values,
      }),
  });
  function field(
    name: Path<SettingsValues>,
    label: string,
    numeric = false,
    description?: string,
  ) {
    return (
      <FormField
        key={name}
        id={`settings-${name}`}
        label={label}
        description={description}
        error={form.getFieldState(name, form.formState).error?.message}
      >
        <Input
          id={`settings-${name}`}
          className="h-11"
          type={numeric ? "number" : "text"}
          {...form.register(name, numeric ? { valueAsNumber: true } : {})}
        />
      </FormField>
    );
  }
  async function submit(values: SettingsValues) {
    try {
      const updated = await mutation.mutateAsync(values);
      client.setQueryData(queryKeys.settings, updated);
      form.reset(values);
      toast({
        title: "Settings saved",
        description: "Your school’s details are up to date.",
      });
      router.refresh();
    } catch (error) {
      applyFormErrors(error, form.setError);
      toast({ title: errorMessage(error), variant: "destructive" });
    }
  }
  return (
    <form
      noValidate
      onSubmit={form.handleSubmit(submit)}
      className="max-w-4xl space-y-6"
    >
      <fieldset disabled={mutation.isPending} className="space-y-6">
        <Card className="shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2.5 text-base">
              <Building2 className="size-5 text-primary" />
              School information
            </CardTitle>
            <CardDescription>
              The basics for your school’s identity and contact details.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5 sm:grid-cols-2">
            {field("name", "School name")}
            <FormField
              id="school-code-readonly"
              label="School code"
              description="Your permanent sign-in code."
            >
              <Input
                id="school-code-readonly"
                value={settings.code}
                readOnly
                className="h-11 bg-slate-50"
              />
            </FormField>
            {field("phone", "School phone")}
            <div className="sm:col-span-2">
              <FormField
                id="settings-address"
                label="School address"
                error={form.formState.errors.address?.message}
              >
                <Textarea
                  id="settings-address"
                  rows={2}
                  {...form.register("address")}
                />
              </FormField>
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2.5 text-base">
              <ReceiptText className="size-5 text-primary" />
              School defaults
            </CardTitle>
            <CardDescription>
              Prepare your fee and academic defaults for the coming modules.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5 sm:grid-cols-3">
            {field(
              "feeDueDay",
              "Fee due day",
              true,
              "Day of the month, from 1 to 31.",
            )}
            {field(
              "lateFine",
              "Late fine (Rs.)",
              true,
              "Whole rupees. Use 0 for no fine.",
            )}
            {field(
              "passingPercentage",
              "Passing percentage",
              true,
              "A percentage from 0 to 100.",
            )}
          </CardContent>
        </Card>
        <Card className="shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2.5 text-base">
              <Landmark className="size-5 text-primary" />
              Bank details
            </CardTitle>
            <CardDescription>
              Optional account details for your school’s records.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5 sm:grid-cols-2">
            {field("bankName", "Bank name")}
            {field("accountTitle", "Account title")}
            <div className="sm:col-span-2">
              {field("accountNumber", "Account number")}
            </div>
          </CardContent>
        </Card>
      </fieldset>
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-white px-6 py-4">
        <p className="text-sm text-muted-foreground">
          {form.formState.isDirty
            ? "You have unsaved changes."
            : "Your settings are up to date."}
        </p>
        <SubmitButton pending={mutation.isPending}>
          <Save className="size-4" />
          Save changes
        </SubmitButton>
      </div>
    </form>
  );
}
