"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { useForm, type Path } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/shared/FormField";
import { SubmitButton } from "@/components/shared/SubmitButton";
import { signupSchema, type SignupValues } from "@/lib/validation";
import { ApiError, applyFormErrors, readProblem } from "@/lib/api-error";
import { toast } from "@/hooks/use-toast";

export function SignupForm() {
  const router = useRouter();
  const [registered, setRegistered] = useState(false);
  const now = new Date();
  const year =
    now.getUTCMonth() < 3 ? now.getUTCFullYear() - 1 : now.getUTCFullYear();
  const form = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      school: { name: "", code: "", ownerName: "", phone: "", address: "" },
      campusName: "Main Campus",
      principal: { name: "", username: "", password: "" },
      session: {
        name: `${year}-${String(year + 1).slice(-2)}`,
        startDate: `${year}-04-01`,
        endDate: `${year + 1}-03-31`,
      },
    },
  });
  const { isSubmitting, errors } = form.formState;
  function field(
    path: Path<SignupValues>,
    label: string,
    type = "text",
    optional = false,
  ) {
    return (
      <FormField
        key={path}
        id={path}
        label={label}
        required={!optional}
        error={form.getFieldState(path, form.formState).error?.message}
      >
        <Input
          id={path}
          type={type}
          className="h-11"
          autoComplete={type === "password" ? "new-password" : "off"}
          {...form.register(path)}
        />
      </FormField>
    );
  }
  async function submit(values: SignupValues) {
    try {
      if (!registered) {
        const response = await fetch("/api/setup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(values),
        });
        if (!response.ok)
          throw new ApiError(response.status, await readProblem(response));
        setRegistered(true);
      }
      const result = await signIn("credentials", {
        schoolCode: values.school.code,
        username: values.principal.username,
        password: values.principal.password,
        redirect: false,
      });
      if (result?.error) {
        form.setError("root", {
          message:
            "Your school was created. Sign in with your new school code and principal credentials.",
        });
        return;
      }
      toast({
        title: "Your school is ready",
        description: "Start by adding your classes and students.",
      });
      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      applyFormErrors(error, form.setError);
      form.setError("root", {
        message:
          error instanceof Error
            ? error.message
            : "Could not create your school.",
      });
    }
  }
  return (
    <div className="w-full">
      <p className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-primary">
        A fresh start
      </p>
      <h1 className="text-3xl font-semibold tracking-tight">
        Make room for a better school day.
      </h1>
      <p className="mt-3 text-base leading-7 text-muted-foreground">
        Set up your school and your principal account.
      </p>
      <form
        onSubmit={form.handleSubmit(submit)}
        noValidate
        className="mt-8 space-y-7"
      >
        <fieldset disabled={registered} className="space-y-4">
          <legend className="mb-4 w-full border-b pb-3 text-sm font-semibold">
            School details
          </legend>
          <div className="grid gap-4 sm:grid-cols-2">
            {field("school.name", "School name")}
            {field("school.code", "School code")}
            {field("school.ownerName", "Owner name")}
            {field("school.phone", "School phone", "tel", true)}
            {field("campusName", "First campus name")}
            {field("school.address", "Address", "text", true)}
          </div>
        </fieldset>
        <fieldset disabled={registered}>
          <legend className="mb-4 w-full border-b pb-3 text-sm font-semibold">
            Principal account
          </legend>
          <div className="grid gap-4 sm:grid-cols-2">
            {field("principal.name", "Principal name")}
            {field("principal.username", "Username")}
          </div>
          <div className="mt-4">
            {field("principal.password", "Password", "password")}
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            At least 8 characters. Keep this account private.
          </p>
        </fieldset>
        <fieldset disabled={registered}>
          <legend className="mb-4 w-full border-b pb-3 text-sm font-semibold">
            First academic session
          </legend>
          <div className="grid gap-4 sm:grid-cols-3">
            {field("session.name", "Session name")}
            {field("session.startDate", "Start date", "date")}
            {field("session.endDate", "End date", "date")}
          </div>
        </fieldset>
        {errors.root && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 p-4 text-sm text-destructive"
          >
            {errors.root.message}
          </p>
        )}
        <SubmitButton pending={isSubmitting} className="h-12 w-full">
          {registered ? "Sign in to your school" : "Create school workspace"}
        </SubmitButton>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have a school?{" "}
        <Link
          href="/login"
          className="font-semibold text-primary hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
