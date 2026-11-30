"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Eye,
  MoreHorizontal,
  Plus,
  RotateCcw,
  UserMinus,
  Users,
  Pencil,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable } from "@/components/shared/DataTable";
import { ErrorState } from "@/components/shared/ErrorState";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { useStudents, useStudentMutation } from "@/hooks/use-students";
import { useActiveCampus } from "@/lib/campus-context";
import { initials } from "@/lib/utils";
import { errorMessage } from "@/lib/api-error";
import { toast } from "@/hooks/use-toast";
import { AttendanceRowAction } from "@/components/features/attendance/AttendanceRowAction";
import { FeePlanRowAction } from "@/components/features/fees/FeePlanRowAction";
import { StudentFilters } from "./StudentFilters";
import { StudentForm } from "./StudentForm";
import type { StudentDetail, StudentFilters as Filters } from "@/types/api";

export function StudentTable() {
  const { campusId } = useActiveCampus();
  const [filters, setFilters] = useState<Filters>({
    campusId,
    status: "ACTIVE",
    page: 1,
    pageSize: 20,
  });
  const [search, setSearch] = useState("");
  const query = useStudents(filters);
  const mutation = useStudentMutation();
  const [form, setForm] = useState<StudentDetail | "new" | null>(null);
  const [changing, setChanging] = useState<StudentDetail | null>(null);
  useEffect(() => {
    const timer = window.setTimeout(
      () =>
        setFilters((current) =>
          current.search === search.trim()
            ? current
            : { ...current, search: search.trim(), page: 1 },
        ),
      300,
    );
    return () => window.clearTimeout(timer);
  }, [search]);
  const admissionSuggestion = query.data?.suggestedAdmissionNo ?? "ADM-00001";
  const add = (
    <Button onClick={() => setForm("new")} disabled={!campusId}>
      <Plus className="size-4" />
      Admit student
    </Button>
  );
  return (
    <>
      <PageHeader
        title="Students"
        description="Every student has a story. Keep their details in one place."
        action={add}
      />
      <StudentFilters
        filters={filters}
        search={search}
        onSearch={setSearch}
        onChange={(next) =>
          setFilters((current) => ({ ...current, ...next, page: 1 }))
        }
      />
      <div className="mb-4 flex items-center justify-between">
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Users className="size-4" />
          <span>
            <strong className="font-medium text-foreground">
              {query.data?.total ?? 0}
            </strong>{" "}
            students
            {filters.status === "ACTIVE"
              ? " actively enrolled"
              : filters.status === "LEFT"
                ? " marked as left"
                : " found"}
          </span>
        </p>
        {query.isFetching && !query.isPending && (
          <span role="status" className="text-sm text-muted-foreground">
            Updating…
          </span>
        )}
      </div>
      {query.isError ? (
        <ErrorState error={query.error} retry={() => void query.refetch()} />
      ) : (
        <div aria-busy={query.isFetching}>
          <DataTable
            items={query.data?.items ?? []}
            loading={query.isPending}
            emptyTitle={
              filters.search || filters.classId || filters.sectionId
                ? "No students match your filters"
                : "A new chapter starts here"
            }
            emptyDescription={
              filters.search || filters.classId || filters.sectionId
                ? "Try another name, admission number or class."
                : "Admit your first student to build your campus directory."
            }
            emptyAction={add}
            pagination={{
              page: filters.page ?? 1,
              pageSize: 20,
              total: query.data?.total ?? 0,
              onChange: (page) =>
                setFilters((current) => ({ ...current, page })),
            }}
            columns={[
              {
                id: "admission",
                header: "Admission no.",
                cell: (student) => (
                  <Link
                    href={`/dashboard/students/${student.id}`}
                    className="font-medium text-primary hover:underline"
                  >
                    {student.admissionNo}
                  </Link>
                ),
              },
              {
                id: "student",
                header: "Student",
                cell: (student) => (
                  <Link
                    href={`/dashboard/students/${student.id}`}
                    aria-label={student.name}
                    className="flex items-center gap-3"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#edf3ff] text-xs font-semibold text-primary">
                      {initials(student.name)}
                    </span>
                    <span className="font-semibold">{student.name}</span>
                  </Link>
                ),
              },
              {
                id: "father",
                header: "Father’s name",
                cell: (student) => (
                  <span className="text-muted-foreground">
                    {student.fatherName}
                  </span>
                ),
              },
              {
                id: "class",
                header: "Class / section",
                cell: (student) => (
                  <span>
                    {student.className}{" "}
                    <span className="text-muted-foreground">
                      · {student.sectionName}
                    </span>
                  </span>
                ),
              },
              {
                id: "mobile",
                header: "Mobile",
                cell: (student) => student.mobile || "—",
              },
              {
                id: "status",
                header: "Status",
                cell: (student) => (
                  <Badge
                    className={
                      student.status === "ACTIVE"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-slate-200 bg-slate-100 text-slate-600"
                    }
                    variant="outline"
                  >
                    {student.status === "ACTIVE" ? "Active" : "Left"}
                  </Badge>
                ),
              },
              {
                id: "actions",
                header: "Actions",
                className: "text-right",
                cell: (student) => (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Actions for ${student.name}`}
                      >
                        <MoreHorizontal className="size-5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <FeePlanRowAction studentId={student.id} />
                      <AttendanceRowAction studentId={student.id} />
                      <DropdownMenuItem asChild>
                        <Link href={`/dashboard/students/${student.id}`}>
                          <Eye className="size-4" />
                          View profile
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => setForm(student)}>
                        <Pencil className="size-4" />
                        Edit details
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() => setChanging(student)}
                        className={
                          student.status === "ACTIVE" ? "text-destructive" : ""
                        }
                      >
                        {student.status === "ACTIVE" ? (
                          <UserMinus className="size-4" />
                        ) : (
                          <RotateCcw className="size-4" />
                        )}
                        {student.status === "ACTIVE"
                          ? "Mark as left"
                          : "Restore student"}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                ),
              },
            ]}
          />
        </div>
      )}
      {form && (
        <StudentForm
          key={form === "new" ? `new-${campusId}` : form.id}
          campusId={campusId}
          admissionSuggestion={admissionSuggestion}
          student={form === "new" ? undefined : form}
          onClose={() => setForm(null)}
        />
      )}
      <ConfirmDialog
        open={Boolean(changing)}
        onOpenChange={(value) => !value && setChanging(null)}
        title={
          changing?.status === "ACTIVE"
            ? `Mark ${changing.name} as left?`
            : `Restore ${changing?.name}?`
        }
        description={
          changing?.status === "ACTIVE"
            ? "Their record will be kept, and they will be hidden from the active students list. You can restore them later."
            : "This student will appear in the active enrollment list again."
        }
        confirmLabel={
          changing?.status === "ACTIVE" ? "Mark as left" : "Restore student"
        }
        destructive={changing?.status === "ACTIVE"}
        pending={mutation.isPending}
        onConfirm={async () => {
          if (!changing) return;
          try {
            await mutation.mutateAsync({
              action: "update",
              id: changing.id,
              data: {
                status: changing.status === "ACTIVE" ? "LEFT" : "ACTIVE",
              },
            });
            toast({
              title:
                changing.status === "ACTIVE"
                  ? "Student marked as left"
                  : "Student restored",
            });
            setChanging(null);
          } catch (error) {
            toast({ title: errorMessage(error), variant: "destructive" });
          }
        }}
      />
    </>
  );
}
