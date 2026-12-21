"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn, getSession } from "next-auth/react";
import { homeForRole } from "@/components/features/attendance/roles";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/shared/FormField";
import { SubmitButton } from "@/components/shared/SubmitButton";
import { loginSchema, type LoginValues } from "@/lib/validation";
import { toast } from "@/hooks/use-toast";

export function LoginForm() {
  const router = useRouter();
  const [visible, setVisible] = useState(false);
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { schoolCode: "", username: "", password: "" },
  });
  const { errors, isSubmitting } = form.formState;
  async function submit(values: LoginValues) {
    try {
      const result = await signIn("credentials", {
        ...values,
        redirect: false,
      });
      if (result?.error) {
        form.setError("root", {
          message: "Invalid school code, username or password.",
        });
        return;
      }
      toast({
        title: "Welcome back",
        description: "Your school workspace is ready.",
      });
      router.push(homeForRole((await getSession())?.user.role));
      router.refresh();
    } catch {
      form.setError("root", {
        message: "We couldn’t sign you in. Please try again.",
      });
    }
  }
  return (
    <div className="w-full">
      <p className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-primary">
        Welcome to SchoolDesk
      </p>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
        Good to see you again.
      </h1>
      <p className="mt-3 text-base leading-7 text-muted-foreground">
        Sign in to pick up where your school day left off.
      </p>
      <form
        onSubmit={form.handleSubmit(submit)}
        noValidate
        className="mt-9 space-y-5"
      >
        <FormField
          id="schoolCode"
          label="School code"
          error={errors.schoolCode?.message}
        >
          <Input
            id="schoolCode"
            autoComplete="organization"
            placeholder="e.g. DEMO"
            className="h-12 uppercase"
            aria-invalid={Boolean(errors.schoolCode)}
            {...form.register("schoolCode")}
          />
        </FormField>
        <FormField
          id="username"
          label="Username"
          error={errors.username?.message}
        >
          <Input
            id="username"
            autoComplete="username"
            placeholder="Your username"
            className="h-12"
            aria-invalid={Boolean(errors.username)}
            {...form.register("username")}
          />
        </FormField>
        <FormField
          id="password"
          label="Password"
          error={errors.password?.message}
        >
          <div className="relative">
            <Input
              id="password"
              type={visible ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              className="h-12 pr-12"
              aria-invalid={Boolean(errors.password)}
              {...form.register("password")}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={visible ? "Hide password" : "Show password"}
              className="absolute right-1 top-1 h-10 w-10 text-muted-foreground"
              onClick={() => setVisible(!visible)}
            >
              {visible ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </Button>
          </div>
        </FormField>
        {errors.root && (
          <p
            role="alert"
            className="rounded-lg border border-destructive/20 bg-red-50 px-4 py-3 text-sm text-destructive"
          >
            {errors.root.message}
          </p>
        )}
        <SubmitButton pending={isSubmitting} className="mt-2 h-12 w-full">
          Sign in to your school
        </SubmitButton>
      </form>
      <p className="mt-7 text-center text-sm text-muted-foreground">
        New to SchoolDesk?{" "}
        <Link
          href="/signup"
          className="font-semibold text-primary hover:underline"
        >
          Create your school
        </Link>
      </p>
      <p className="mt-9 flex items-center justify-center gap-2 border-t pt-6 text-sm text-muted-foreground">
        <LockKeyhole className="size-4" />
        Your school’s data stays in your school.
      </p>
    </div>
  );
}
