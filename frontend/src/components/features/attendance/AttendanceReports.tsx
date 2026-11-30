"use client";
import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/shared/PageHeader";
import { FormField } from "@/components/shared/FormField";
import { DataTable } from "@/components/shared/DataTable";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { ErrorState } from "@/components/shared/ErrorState";
import {
  AttendanceClassSelect,
  AttendanceFilters,
  FilterField,
  Percentage,
} from "./AttendanceShared";
import {
  useAllAbsentees,
  useAllLowAttendance,
  useAttendanceAbsentees,
  useAttendanceLow,
  useAttendanceSchool,
  useAttendanceClasses,
} from "./data";
import {
  dateLabel,
  monthStart,
  statusInfo,
  statusOrder,
  todayUTC,
} from "./format";
import { lowFiltersSchema, type LowFilterValues } from "./validation";
import { AttendanceReportPrint } from "./AttendancePrint";
import type { AbsenteeFilters, LowFilters } from "@/types/attendance";

export function AbsenteesPage() {
  const [filters, setFilters] = useState<AbsenteeFilters>({
    date: todayUTC(),
    page: 1,
    pageSize: 20,
  });
  const query = useAttendanceAbsentees(filters);
  const all = useAllAbsentees(filters);
  const school = useAttendanceSchool();
  const classes = useAttendanceClasses();
  const [printing, setPrinting] = useState(false);
  const error = query.error ?? all.error ?? school.error;
  const scope = `${filters.classId ? (classes.data?.find((item) => item.id === filters.classId)?.name ?? "Selected class") : "All classes"} · ${dateLabel(filters.date)}`;
  return (
    <>
      <PageHeader
        eyebrow="School-wide attendance"
        title="Absentees"
        description="Students explicitly marked Absent. Leave, Late and unmarked days are excluded."
        action={
          <Button
            variant="outline"
            disabled={!all.data || !school.data || Boolean(error)}
            onClick={() => setPrinting(true)}
          >
            Print absentees
          </Button>
        }
      />
      <AttendanceFilters>
        <FilterField label="Date">
          <Input
            aria-label="Absentees date"
            type="date"
            value={filters.date}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                date: event.target.value || todayUTC(),
                page: 1,
              }))
            }
          />
        </FilterField>
        <FilterField label="Class">
          <AttendanceClassSelect
            optional
            value={filters.classId ?? ""}
            onChange={(classId) =>
              setFilters((current) => ({
                ...current,
                classId: classId || undefined,
                page: 1,
              }))
            }
          />
        </FilterField>
      </AttendanceFilters>
      {error ? (
        <ErrorState
          error={error}
          retry={() => {
            void query.refetch();
            void all.refetch();
            void school.refetch();
          }}
        />
      ) : query.isPending ? (
        <LoadingSkeleton />
      ) : !query.data?.items.length ? (
        <div className="rounded-xl border bg-white px-6 py-12 text-center">
          <CheckCircle2 className="mx-auto mb-3 size-9 text-emerald-600" />
          <h2 className="text-lg font-semibold">
            No absentees — full attendance
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            No students were marked Absent for these filters. Unmarked days are
            not counted as absences.
          </p>
        </div>
      ) : (
        <DataTable
          items={(query.data?.items ?? []).map((row) => ({
            ...row,
            id: row.student.studentId,
          }))}
          pagination={{
            page: filters.page ?? 1,
            pageSize: 20,
            total: query.data?.total ?? 0,
            onChange: (page) => setFilters((current) => ({ ...current, page })),
          }}
          columns={[
            {
              id: "student",
              header: "Student",
              cell: (row) => <strong>{row.student.name}</strong>,
            },
            {
              id: "class",
              header: "Class",
              cell: (row) => row.student.className,
            },
            {
              id: "section",
              header: "Section",
              cell: (row) => row.student.sectionName,
            },
            {
              id: "roll",
              header: "Roll",
              cell: (row) => row.student.rollNo ?? "—",
            },
            {
              id: "note",
              header: "Note",
              cell: (row) => (
                <span className="inline-block max-w-sm whitespace-normal">
                  {row.note || "—"}
                </span>
              ),
            },
          ]}
        />
      )}
      {printing && all.data && school.data && (
        <AttendanceReportPrint
          title="Absentees"
          school={school.data}
          scope={scope}
          absentees={all.data}
          onClose={() => setPrinting(false)}
        />
      )}
    </>
  );
}
export function LowAttendancePage() {
  const [filters, setFilters] = useState<LowFilters>({
    from: monthStart(),
    to: todayUTC(),
    threshold: 75,
    page: 1,
    pageSize: 20,
  });
  const query = useAttendanceLow(filters);
  const all = useAllLowAttendance(filters);
  const school = useAttendanceSchool();
  const classes = useAttendanceClasses();
  const [printing, setPrinting] = useState(false);
  const form = useForm<LowFilterValues>({
    resolver: zodResolver(lowFiltersSchema),
    defaultValues: {
      classId: "",
      from: filters.from,
      to: filters.to,
      threshold: 75,
    },
  });
  const errors = form.formState.errors;
  const error = query.error ?? all.error ?? school.error;
  const scope = `${filters.classId ? (classes.data?.find((item) => item.id === filters.classId)?.name ?? "Selected class") : "All classes"} · ${dateLabel(filters.from)} to ${dateLabel(filters.to)} · Below ${filters.threshold}%`;
  return (
    <>
      <PageHeader
        eyebrow="Guardian follow-up"
        title="Low attendance"
        description="Students strictly below your threshold, lowest percentage first. Students with no marked days are excluded."
        action={
          <Button
            variant="outline"
            disabled={!all.data || !school.data || Boolean(error)}
            onClick={() => setPrinting(true)}
          >
            Print low attendance
          </Button>
        }
      />
      <form
        noValidate
        onSubmit={form.handleSubmit((value) =>
          setFilters({
            ...value,
            classId: value.classId || undefined,
            page: 1,
            pageSize: 20,
          }),
        )}
      >
        <AttendanceFilters>
          <FilterField label="Class">
            <Controller
              name="classId"
              control={form.control}
              render={({ field }) => (
                <AttendanceClassSelect
                  optional
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
          </FilterField>
          <FormField
            id="attendance-from"
            label="From"
            error={errors.from?.message}
          >
            <Input
              id="attendance-from"
              type="date"
              {...form.register("from")}
            />
          </FormField>
          <FormField id="attendance-to" label="To" error={errors.to?.message}>
            <Input id="attendance-to" type="date" {...form.register("to")} />
          </FormField>
          <FormField
            id="attendance-threshold"
            label="Threshold %"
            error={errors.threshold?.message}
          >
            <Input
              id="attendance-threshold"
              type="number"
              min="1"
              max="100"
              step="0.1"
              {...form.register("threshold", { valueAsNumber: true })}
            />
          </FormField>
          <Button type="submit">Apply filters</Button>
        </AttendanceFilters>
      </form>
      {error ? (
        <ErrorState
          error={error}
          retry={() => {
            void query.refetch();
            void all.refetch();
            void school.refetch();
          }}
        />
      ) : (
        <>
          <DataTable
            items={(query.data?.items ?? []).map((row) => ({
              ...row,
              id: row.student.studentId,
            }))}
            loading={query.isPending}
            emptyTitle="No students below this threshold"
            emptyDescription="Choose another period or threshold to review attendance."
            pagination={{
              page: filters.page ?? 1,
              pageSize: 20,
              total: query.data?.total ?? 0,
              onChange: (page) =>
                setFilters((current) => ({ ...current, page })),
            }}
            columns={[
              {
                id: "student",
                header: "Student",
                cell: (row) => <strong>{row.student.name}</strong>,
              },
              {
                id: "class",
                header: "Class / section",
                cell: (row) =>
                  `${row.student.className} · ${row.student.sectionName}`,
              },
              {
                id: "roll",
                header: "Roll",
                cell: (row) => row.student.rollNo ?? "—",
              },
              {
                id: "father",
                header: "Father",
                cell: (row) => row.student.fatherName,
              },
              {
                id: "phone",
                header: "Father phone",
                cell: (row) =>
                  row.student.phone ? (
                    <a
                      href={`tel:${row.student.phone}`}
                      className="text-primary hover:underline"
                    >
                      {row.student.phone}
                    </a>
                  ) : (
                    "—"
                  ),
              },
              ...statusOrder.map((status) => ({
                id: status,
                header: statusInfo[status].short,
                cell: (row: import("@/types/attendance").LowAttendance) =>
                  row.totals[statusInfo[status].field],
              })),
              {
                id: "percentage",
                header: "%",
                cell: (row) => (
                  <Percentage
                    value={row.percentage}
                    threshold={filters.threshold}
                  />
                ),
              },
            ]}
          />
          <p
            data-testid="low-attendance-count"
            className="mt-4 rounded-xl border bg-white p-4 text-sm font-semibold"
            aria-live="polite"
          >
            {query.data?.total ?? 0} students across all filtered pages · Below{" "}
            {filters.threshold}%
          </p>
        </>
      )}
      {printing && all.data && school.data && (
        <AttendanceReportPrint
          title="Low attendance"
          school={school.data}
          scope={scope}
          low={all.data}
          onClose={() => setPrinting(false)}
        />
      )}
    </>
  );
}
