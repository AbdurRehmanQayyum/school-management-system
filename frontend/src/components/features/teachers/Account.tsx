"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ApiError, errorMessage } from "@/lib/api-error";
import { WorkDialog } from "@/components/features/homework/Shared";
import { OneTimePassword } from "@/components/features/parents/OneTimePassword";
import { PortalState } from "@/components/features/portal/Shared";
import { FormField } from "@/components/shared/FormField";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/shared/SubmitButton";
import type { Teacher, TeacherAccount, Credentials } from "@/types/teachers";
import { useTeacherAccount, useTeacherWrite } from "./data";
const schema = z.object({
  username: z.string().trim().min(1, "Enter a username.").max(256),
  initialPassword: z.string().max(256),
});
function AccountEditor({
  teacher,
  account,
  onSecret,
}: {
  teacher: Teacher;
  account: TeacherAccount | null;
  onSecret: (username: string, password: string) => void;
}) {
  const create = useTeacherWrite<Credentials>(),
    command = useTeacherWrite<{ temporaryPassword?: string }>(),
    [confirm, setConfirm] = useState(""),
    [error, setError] = useState("");
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { username: "", initialPassword: "" },
  });
  if (!account)
    return (
      <form
        className="space-y-5"
        noValidate
        onSubmit={form.handleSubmit(async (v) => {
          try {
            const data = await create.mutateAsync({
              path: "/" + teacher.id + "/account",
              method: "POST",
              body: {
                username: v.username,
                ...(v.initialPassword
                  ? { initialPassword: v.initialPassword }
                  : {}),
              },
            });
            form.reset();
            create.reset();
            onSecret(data.account.username, data.temporaryPassword);
          } catch (e) {
            form.setError("root", { message: errorMessage(e) });
          }
        })}
      >
        <FormField
          id="teacher-username"
          label="Username"
          required
          error={form.formState.errors.username?.message}
        >
          <Input
            id="teacher-username"
            autoComplete="off"
            {...form.register("username")}
          />
        </FormField>
        <FormField
          id="teacher-password"
          label="Initial password"
          description="Leave blank to generate a temporary password."
        >
          <Input
            id="teacher-password"
            type="password"
            autoComplete="new-password"
            {...form.register("initialPassword")}
          />
        </FormField>
        {form.formState.errors.root && (
          <p role="alert" className="text-destructive">
            {form.formState.errors.root.message}
          </p>
        )}
        <SubmitButton pending={create.isPending}>Create account</SubmitButton>
      </form>
    );
  return (
    <div className="space-y-5">
      <div className="rounded-xl border p-4">
        <p className="font-medium">{account.username}</p>
        <p className="mt-2 text-sm">
          {account.isActive ? "Active" : "Inactive"}
          {account.mustChangePassword ? " · Temporary password" : ""}
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button variant="outline" onClick={() => setConfirm("reset-password")}>
          Reset password
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            setConfirm(account.isActive ? "deactivate" : "activate")
          }
        >
          {account.isActive ? "Deactivate" : "Activate"}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <ConfirmDialog
        open={!!confirm}
        onOpenChange={(o) => !o && setConfirm("")}
        title={
          confirm === "reset-password"
            ? "Reset teacher password?"
            : confirm === "deactivate"
              ? "Deactivate teacher account?"
              : "Activate teacher account?"
        }
        description={
          confirm === "reset-password"
            ? "The current password will stop working. Store the replacement when it appears."
            : "Account activity controls teacher login and access."
        }
        confirmLabel="Continue"
        pending={command.isPending}
        onConfirm={async () => {
          try {
            const data = await command.mutateAsync({
              path: "/" + account.id + "/" + confirm,
              method: "POST",
            });
            command.reset();
            setConfirm("");
            setError("");
            if (data?.temporaryPassword)
              onSecret(account.username, data.temporaryPassword);
            else toast.success("Account updated");
          } catch (e) {
            setError(errorMessage(e));
            setConfirm("");
          }
        }}
      />
    </div>
  );
}
export function Account({
  teacher,
  onClose,
}: {
  teacher: Teacher;
  onClose: () => void;
}) {
  const query = useTeacherAccount(teacher.id),
    [secret, setSecret] = useState<{
      username: string;
      password: string;
    } | null>(null);
  if (secret)
    return (
      <OneTimePassword
        {...secret}
        onClose={() => {
          setSecret(null);
          onClose();
        }}
      />
    );
  // A missing linked account is represented by 404, never by a cached credential.
  const missing = query.error instanceof ApiError && query.error.status === 404;
  return (
    <WorkDialog
      title={"Account · " + teacher.name}
      description="Manage teacher sign-in. Passwords are shown only once after creation or reset."
      onClose={onClose}
    >
      {missing ? (
        <AccountEditor
          teacher={teacher}
          account={null}
          onSecret={(username, password) => setSecret({ username, password })}
        />
      ) : (
        <PortalState query={query}>
          {(account) => (
            <AccountEditor
              teacher={teacher}
              account={account}
              onSecret={(username, password) =>
                setSecret({ username, password })
              }
            />
          )}
        </PortalState>
      )}
    </WorkDialog>
  );
}
