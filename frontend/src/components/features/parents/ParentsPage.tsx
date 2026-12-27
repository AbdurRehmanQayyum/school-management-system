"use client";
import { StatusBadge as SharedStatusBadge } from "@/components/shared/StatusBadge";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { canManageParents } from "@/components/features/attendance/roles";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { ErrorState } from "@/components/shared/ErrorState";
import { SelectField } from "@/components/shared/SelectField";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type {
  ParentAccount,
  ParentFilters,
  ParentPassword,
} from "@/types/parents";
import { useWorkWrite } from "@/components/features/homework/data";
import { AccessDenied, WorkDate } from "@/components/features/homework/Shared";
import { useParents, useParentStudents } from "./data";
import { ParentForm } from "./ParentForm";
import { OneTimePassword } from "./OneTimePassword";

export function ParentsPage() {
  const allowed = canManageParents(useSession().data?.user.role);
  const [filters, setFilters] = useState<ParentFilters>({
      page: 1,
      pageSize: 20,
    }),
    [create, setCreate] = useState(false),
    [credential, setCredential] = useState<{
      username: string;
      password: string;
    }>(),
    [action, setAction] = useState<{
      parent: ParentAccount;
      kind: "reset-password" | "activate" | "deactivate";
    }>();
  const rows = useParents(filters, allowed),
    students = useParentStudents(allowed),
    write = useWorkWrite<ParentPassword | ParentAccount>("parents");
  if (!allowed) return <AccessDenied />;
  const columns: Column<ParentAccount>[] = [
    {
      id: "username",
      header: "Username",
      cell: (row) => <strong>{row.username}</strong>,
    },
    { id: "display", header: "Display name", cell: (row) => row.displayName },
    {
      id: "student",
      header: "Linked student",
      cell: (row) => {
        const student = students.data?.find((x) => x.id === row.studentId);
        return (
          <div>
            <p>{row.studentName ?? "Student unavailable"}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {student
                ? student.className + " / " + student.sectionName
                : "Class unavailable"}
            </p>
          </div>
        );
      },
    },
    {
      id: "active",
      header: "Status",
      cell: (row) => (
        <SharedStatusBadge status={row.isActive ? "ACTIVE" : "INACTIVE"}>
          {row.isActive ? "Active" : "Inactive"}
        </SharedStatusBadge>
      ),
    },
    {
      id: "password",
      header: "Must change password",
      cell: (row) => (row.mustChangePassword ? "Yes" : "No"),
    },
    {
      id: "login",
      header: "Last login",
      cell: (row) => <WorkDate value={row.lastLoginAt} />,
    },
    {
      id: "actions",
      header: "Actions",
      cell: (row) => (
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setAction({ parent: row, kind: "reset-password" })}
          >
            Reset password
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              setAction({
                parent: row,
                kind: row.isActive ? "deactivate" : "activate",
              })
            }
          >
            {row.isActive ? "Deactivate" : "Activate"}
          </Button>
        </div>
      ),
    },
  ];
  const actionLabel =
    action?.kind === "reset-password"
      ? "Reset password"
      : action?.kind === "deactivate"
        ? "Deactivate parent"
        : "Activate parent";
  return (
    <>
      <PageHeader
        title="Parent Accounts"
        description="Manage parent access to each child's school information."
        action={
          <Button onClick={() => setCreate(true)}>Create parent account</Button>
        }
      />
      <div className="mb-6 max-w-lg">
        <SelectField
          label="Filter linked student"
          value={filters.studentId ?? "ALL"}
          onChange={(value) =>
            setFilters({
              ...filters,
              studentId: value === "ALL" ? undefined : value,
              page: 1,
            })
          }
          options={[
            { value: "ALL", label: "All students" },
            ...(students.data ?? []).map((x) => ({
              value: x.id,
              label: x.name + " · " + x.className + " / " + x.sectionName,
            })),
          ]}
        />
      </div>
      {students.error && (
        <div className="mb-5">
          <ErrorState
            error={students.error}
            retry={() => void students.refetch()}
          />
        </div>
      )}
      {rows.error ? (
        <ErrorState error={rows.error} retry={() => void rows.refetch()} />
      ) : (
        <DataTable
          items={rows.data?.items ?? []}
          loading={rows.isPending}
          columns={columns}
          emptyTitle="No parent accounts yet"
          emptyDescription="Create an account and share its one-time credential with the parent."
          pagination={{
            page: filters.page,
            pageSize: filters.pageSize,
            total: rows.data?.total ?? 0,
            onChange: (page) => setFilters({ ...filters, page }),
          }}
        />
      )}
      {create && (
        <ParentForm
          onClose={() => setCreate(false)}
          onCreated={(result) => {
            setCreate(false);
            setCredential({
              username: result.parent.username,
              password: result.temporaryPassword,
            });
            toast.success("Parent account created");
          }}
        />
      )}
      {credential && (
        <OneTimePassword
          username={credential.username}
          password={credential.password}
          onClose={() => {
            setCredential(undefined);
            write.reset();
          }}
        />
      )}
      <ConfirmDialog
        open={!!action}
        onOpenChange={(open) => !open && setAction(undefined)}
        title={actionLabel + "?"}
        description={
          action?.kind === "reset-password"
            ? "The old password will stop working. Save the new temporary credential when it appears."
            : action?.kind === "deactivate"
              ? "This parent will be unable to log in or read the portal."
              : "This parent will be able to log in again."
        }
        confirmLabel={actionLabel}
        pending={write.isPending}
        destructive={action?.kind !== "activate"}
        onConfirm={async () => {
          try {
            const result = await write.mutateAsync({
              path: action!.parent.id + "/" + action!.kind,
              method: "POST",
            });
            if ("temporaryPassword" in result)
              setCredential({
                username: action!.parent.username,
                password: result.temporaryPassword,
              });
            toast.success(
              action!.kind === "reset-password"
                ? "Password reset"
                : action!.kind === "deactivate"
                  ? "Parent deactivated"
                  : "Parent activated",
            );
            write.reset();
            setAction(undefined);
          } catch {
            write.reset();
          }
        }}
      />
    </>
  );
}
