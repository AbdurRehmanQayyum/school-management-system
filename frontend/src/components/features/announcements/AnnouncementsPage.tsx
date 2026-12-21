"use client";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { canManageSchoolWork } from "@/components/features/attendance/roles";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { ErrorState } from "@/components/shared/ErrorState";
import { SelectField } from "@/components/shared/SelectField";
import { Button } from "@/components/ui/button";
import type { Announcement, AnnouncementFilters } from "@/types/homework";
import {
  useWorkOptions,
  useWorkWrite,
} from "@/components/features/homework/data";
import {
  AccessDenied,
  ScopeChip,
  WorkActions,
  WorkDate,
} from "@/components/features/homework/Shared";
import { useAnnouncements } from "./data";
import { AnnouncementForm } from "./AnnouncementForm";

export function AnnouncementsPage() {
  const role = useSession().data?.user.role;
  const [filters, setFilters] = useState<AnnouncementFilters>({
      page: 1,
      pageSize: 20,
    }),
    [edit, setEdit] = useState<Announcement | "new">(),
    [remove, setRemove] = useState<Announcement>();
  const rows = useAnnouncements(filters),
    options = useWorkOptions(),
    write = useWorkWrite("announcements");
  if (!canManageSchoolWork(role)) return <AccessDenied />;
  const columns: Column<Announcement>[] = [
    {
      id: "title",
      header: "Title",
      cell: (row) => <strong>{row.title}</strong>,
    },
    {
      id: "scope",
      header: "Scope",
      cell: (row) => (
        <ScopeChip
          classId={row.classId}
          className={
            options.data?.classes.find((x) => x.id === row.classId)?.name
          }
        />
      ),
    },
    {
      id: "published",
      header: "Published",
      cell: (row) => <WorkDate value={row.publishedAt} />,
    },
    {
      id: "actions",
      header: "Actions",
      cell: (row) => (
        <WorkActions
          title={row.title}
          onEdit={() => setEdit(row)}
          onDelete={() => setRemove(row)}
        />
      ),
    },
  ];
  return (
    <>
      <PageHeader
        title="Announcements"
        description="Keep families informed with school-wide and class notices."
        action={
          <Button onClick={() => setEdit("new")}>Create announcement</Button>
        }
      />
      <div className="mb-6 max-w-sm">
        <SelectField
          label="Filter announcement class"
          value={filters.classId ?? "ALL"}
          onChange={(value) =>
            setFilters({
              ...filters,
              classId: value === "ALL" ? undefined : value,
              page: 1,
            })
          }
          options={[
            { value: "ALL", label: "All classes and whole school" },
            ...(options.data?.classes ?? []).map((x) => ({
              value: x.id,
              label: x.name,
            })),
          ]}
        />
      </div>
      {rows.error || options.error ? (
        <ErrorState
          error={rows.error ?? options.error}
          retry={() => {
            void rows.refetch();
            void options.refetch();
          }}
        />
      ) : (
        <DataTable
          items={rows.data?.items ?? []}
          loading={rows.isPending || options.isPending}
          columns={columns}
          emptyTitle="No announcements yet"
          emptyDescription="Publish a notice to keep your school community informed."
          pagination={{
            page: filters.page,
            pageSize: filters.pageSize,
            total: rows.data?.total ?? 0,
            onChange: (page) => setFilters({ ...filters, page }),
          }}
        />
      )}
      {edit && (
        <AnnouncementForm
          announcement={edit === "new" ? undefined : edit}
          onClose={() => setEdit(undefined)}
        />
      )}
      <ConfirmDialog
        open={!!remove}
        onOpenChange={(open) => !open && setRemove(undefined)}
        title="Delete announcement?"
        description={
          "Delete " +
          (remove?.title ?? "this notice") +
          "? Families will no longer see it."
        }
        confirmLabel="Delete announcement"
        pending={write.isPending}
        onConfirm={async () => {
          try {
            await write.mutateAsync({ path: remove!.id, method: "DELETE" });
            toast.success("Announcement deleted");
            setRemove(undefined);
            setFilters({ ...filters, page: 1 });
          } catch {}
        }}
      />
    </>
  );
}
