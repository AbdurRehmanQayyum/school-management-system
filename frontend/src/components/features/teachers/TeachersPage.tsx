"use client";
import { StatusBadge as SharedStatusBadge } from "@/components/shared/StatusBadge";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import {
  canManageTeacherAccounts,
  isStaffRole,
} from "@/components/features/attendance/roles";
import { AccessDenied } from "@/components/features/homework/Shared";
import { DataTable } from "@/components/shared/DataTable";
import { PageHeader } from "@/components/shared/PageHeader";
import { ErrorState } from "@/components/shared/ErrorState";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { SelectField } from "@/components/shared/SelectField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { feeDate, money } from "@/lib/fees/money";
import type { Teacher } from "@/types/teachers";
import { TeacherForm } from "./TeacherForm";
import { Assignments } from "./Assignments";
import { Account } from "./Account";
import { useTeachers, useTeacherWrite } from "./data";
export default function TeachersPage() {
  const role = useSession().data?.user.role;
  return isStaffRole(role) ? <Teachers role={role!} /> : <AccessDenied />;
}
function Teachers({ role }: { role: string }) {
  const [search, setSearch] = useState(""),
    [active, setActive] = useState("ALL"),
    [page, setPage] = useState(1),
    [dialog, setDialog] = useState<{
      kind: "edit" | "assignments" | "account";
      teacher?: Teacher;
    } | null>(null),
    [remove, setRemove] = useState<Teacher | null>(null);
  const filters = {
      search,
      isActive: active === "ALL" ? undefined : active,
      page,
      pageSize: 20,
    },
    query = useTeachers(filters),
    write = useTeacherWrite();
  return (
    <>
      <PageHeader
        title="Teachers"
        description="Manage teacher profiles, teaching assignments and school accounts."
        action={
          <Button onClick={() => setDialog({ kind: "edit" })}>
            Create teacher
          </Button>
        }
      />
      <details open className="mb-6 rounded-xl border bg-card p-4">
        <summary className="mb-3 min-h-11 cursor-pointer text-sm font-medium md:hidden">
          Filters
        </summary>
        <div className="flex flex-wrap gap-4">
          <Input
            aria-label="Search teachers"
            placeholder="Search by name"
            className="sm:max-w-xs"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <SelectField
            label="Teacher activity"
            value={active}
            onChange={(v) => {
              setActive(v);
              setPage(1);
            }}
            options={[
              { value: "ALL", label: "All teachers" },
              { value: "true", label: "Active" },
              { value: "false", label: "Inactive" },
            ]}
          />
        </div>
      </details>
      {query.error ? (
        <ErrorState error={query.error} retry={() => void query.refetch()} />
      ) : (
        <DataTable
          loading={query.isPending}
          items={query.data?.items ?? []}
          emptyTitle="No teachers found"
          emptyDescription="Create a teacher or adjust your filters."
          columns={[
            {
              id: "name",
              header: "Name",
              cell: (t) => <strong title={t.name}>{t.name}</strong>,
            },
            {
              id: "designation",
              header: "Designation",
              cell: (t) => t.designation ?? "—",
            },
            { id: "phone", header: "Phone", cell: (t) => t.phone ?? "—" },
            { id: "email", header: "Email", cell: (t) => t.email ?? "—" },
            {
              id: "joining",
              header: "Joining date",
              cell: (t) => feeDate(t.joiningDate),
            },
            {
              id: "active",
              header: "Active",
              cell: (t) => (
                <SharedStatusBadge status={t.isActive ? "ACTIVE" : "INACTIVE"}>
                  {t.isActive ? "Active" : "Inactive"}
                </SharedStatusBadge>
              ),
            },
            {
              id: "salary",
              header: "Salary",
              cell: (t) => (t.salary === null ? "—" : money(t.salary)),
            },
            {
              id: "actions",
              header: "Actions",
              cell: (t) => (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={"Edit " + t.name}
                    onClick={() => setDialog({ kind: "edit", teacher: t })}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={"Assignments for " + t.name}
                    onClick={() =>
                      setDialog({ kind: "assignments", teacher: t })
                    }
                  >
                    Assignments
                  </Button>
                  {canManageTeacherAccounts(role) && (
                    <Button
                      variant="outline"
                      size="sm"
                      aria-label={"Account for " + t.name}
                      onClick={() => setDialog({ kind: "account", teacher: t })}
                    >
                      Account
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-destructive"
                    aria-label={"Delete " + t.name}
                    onClick={() => setRemove(t)}
                  >
                    Delete
                  </Button>
                </div>
              ),
            },
          ]}
          pagination={
            query.data
              ? { ...filters, total: query.data.total, onChange: setPage }
              : undefined
          }
        />
      )}
      {dialog?.kind === "edit" && (
        <TeacherForm teacher={dialog.teacher} onClose={() => setDialog(null)} />
      )}{" "}
      {dialog?.kind === "assignments" && dialog.teacher && (
        <Assignments teacher={dialog.teacher} onClose={() => setDialog(null)} />
      )}{" "}
      {dialog?.kind === "account" &&
        dialog.teacher &&
        canManageTeacherAccounts(role) && (
          <Account teacher={dialog.teacher} onClose={() => setDialog(null)} />
        )}
      <ConfirmDialog
        open={!!remove}
        onOpenChange={(o) => !o && setRemove(null)}
        title={"Delete " + remove?.name + "?"}
        description="A teacher can only be deleted when no assignments or account remain. Deactivate a linked profile instead."
        confirmLabel="Delete teacher"
        pending={write.isPending}
        onConfirm={async () => {
          if (!remove) return;
          try {
            await write.mutateAsync({
              path: "/" + remove.id,
              method: "DELETE",
            });
            toast.success("Teacher deleted");
            setRemove(null);
          } catch {
            setRemove(null);
          }
        }}
      />
    </>
  );
}
