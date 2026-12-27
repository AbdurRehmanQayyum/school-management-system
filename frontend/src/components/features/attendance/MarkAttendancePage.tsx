"use client";
import { statusTone } from "@/components/shared/status";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/shared/PageHeader";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { ErrorState } from "@/components/shared/ErrorState";
import { EmptyState } from "@/components/shared/EmptyState";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { toast } from "@/hooks/use-toast";
import { ApiError, errorMessage } from "@/lib/api-error";
import { useAttendanceSheet, useMarkAttendance, sheetKey } from "./data";
import {
  AttendanceFilters,
  FilterField,
  GroupSelectors,
  StatusChip,
  useAttendanceGroup,
  useCanMarkAttendance,
} from "./AttendanceShared";
import {
  dateLabel,
  keyStatus,
  statusInfo,
  statusOrder,
  todayUTC,
} from "./format";
import { draftSchema, type MarkDraft } from "./validation";
import type {
  AttendanceSheet,
  AttendanceStatus,
  MarkAttendance,
  MarkResult,
} from "@/types/attendance";
const toDraft = (sheet: AttendanceSheet): MarkDraft => ({
  entries: sheet.students.map((student) => ({
    studentId: student.studentId,
    status: student.status,
    note: student.note ?? "",
  })),
});

export function MarkAttendancePage() {
  const group = useAttendanceGroup();
  const [date, setDate] = useState(todayUTC);
  const scope = { classId: group.classId, sectionId: group.sectionId, date };
  const dateValid = /^\d{4}-\d{2}-\d{2}$/.test(date) && date <= todayUTC();
  const query = useAttendanceSheet(scope, dateValid);
  const mutation = useMarkAttendance();
  const client = useQueryClient();
  const error = group.error ?? query.error;
  return (
    <>
      <PageHeader
        eyebrow="School-wide attendance"
        title="Mark attendance"
        description="Mark a day in a few keystrokes. Existing marks are ready to edit."
      />
      <AttendanceFilters>
        <GroupSelectors group={group} disabled={mutation.isPending} />
        <FilterField label="Date">
          <Input
            aria-label="Attendance date"
            type="date"
            max={todayUTC()}
            value={date}
            disabled={mutation.isPending}
            aria-invalid={!dateValid}
            onChange={(event) => setDate(event.target.value)}
          />
          {!dateValid && (
            <p role="alert" className="mt-2 text-sm text-destructive">
              Choose today or a past date.
            </p>
          )}
        </FilterField>
      </AttendanceFilters>
      {error ? (
        <ErrorState
          error={error}
          retry={() => {
            void group.classes.refetch();
            void group.sections.refetch();
            void query.refetch();
          }}
        />
      ) : group.classes.isPending ||
        (group.sectionId && dateValid && query.isPending) ? (
        <LoadingSkeleton />
      ) : !group.classId || !group.sectionId ? (
        <EmptyState
          title="Choose a class and section"
          description="Classes and sections from your school appear in the filters above."
        />
      ) : dateValid && query.data ? (
        <MarkEditor
          key={`${scope.classId}-${scope.sectionId}-${date}`}
          sheet={query.data}
          pending={mutation.isPending}
          save={async (entries) => {
            const result = await mutation.mutateAsync({ ...scope, entries });
            return {
              result,
              sheet:
                client.getQueryData<AttendanceSheet>(sheetKey(scope)) ??
                query.data!,
            };
          }}
        />
      ) : null}
    </>
  );
}
function MarkEditor({
  sheet,
  pending,
  save,
}: {
  sheet: AttendanceSheet;
  pending: boolean;
  save: (
    entries: MarkAttendance["entries"],
  ) => Promise<{ result: MarkResult; sheet: AttendanceSheet }>;
}) {
  const allowed = useCanMarkAttendance();
  const form = useForm<MarkDraft>({
    resolver: zodResolver(draftSchema),
    defaultValues: toDraft(sheet),
  });
  const rows = form.watch("entries");
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  const [attempted, setAttempted] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [emptyError, setEmptyError] = useState("");
  const missing = rows.filter((row) => row.status === null).length;
  function setStatus(index: number, status: AttendanceStatus | null) {
    form.setValue(`entries.${index}.status`, status, {
      shouldDirty: true,
      shouldValidate: true,
    });
    setEmptyError("");
  }
  async function submit() {
    const values = form.getValues();
    const included = values.entries
      .map((row, index) => ({ row, index }))
      .filter(({ row }) => row.status !== null);
    if (!included.length) {
      setEmptyError(
        "Choose at least one status before saving. Clear all only resets this draft.",
      );
      setConfirm(false);
      return;
    }
    try {
      const response = await save(
        included.map(({ row }) => ({
          studentId: row.studentId,
          status: row.status!,
          note: row.note || null,
        })),
      );
      form.reset(toDraft(response.sheet));
      setAttempted(false);
      setConfirm(false);
      toast({
        title: `Attendance saved · ${response.result.saved} saved, ${response.result.updated} updated`,
      });
    } catch (error) {
      if (error instanceof ApiError)
        for (const [field, messages] of Object.entries(
          error.problem.errors ?? {},
        )) {
          const match = /^entries\[(\d+)\]\.(status|note)$/.exec(field);
          if (match) {
            const index = included[Number(match[1])]?.index;
            if (index !== undefined)
              form.setError(
                `entries.${index}.${match[2] as "note" | "status"}`,
                { message: messages.join(" ") },
              );
          }
        }
      toast({ title: errorMessage(error), variant: "destructive" });
      setConfirm(false);
    }
  }
  if (!sheet.students.length)
    return (
      <EmptyState
        title="No students in this section"
        description="Admit a student or choose another section to begin."
      />
    );
  return (
    <form
      className="attendance-editor @container"
      noValidate
      onSubmit={form.handleSubmit(() => {
        setAttempted(true);
        if (!rows.some((row) => row.status !== null)) {
          setEmptyError(
            "Choose at least one status before saving. Clear all only resets this draft.",
          );
          return;
        }
        if (missing) setConfirm(true);
        else void submit();
      })}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <strong>{dateLabel(sheet.date)}</strong>
          {sheet.students.some((student) => student.isMarked) && (
            <Badge
              variant="secondary"
              title="Previously saved. The person and time of marking are unavailable."
            >
              Already marked
            </Badge>
          )}
          <span className="text-sm text-muted-foreground">
            {rows.length - missing} of {rows.length} marked
          </span>
        </div>
        {allowed && (
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() =>
                rows.forEach((_, index) => setStatus(index, "PRESENT"))
              }
            >
              Mark all Present
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => {
                rows.forEach((_, index) => setStatus(index, null));
                setAttempted(false);
              }}
            >
              Clear all
            </Button>
          </div>
        )}
      </div>
      {allowed && (
        <p className="mb-4 text-sm text-muted-foreground">
          Focus a row: ↑ / ↓ move between students; P = Present, A = Absent, L =
          Leave, T = Late. Clear all resets the draft; saved marks can be edited
          but cannot be deleted.
        </p>
      )}
      <div
        role="table"
        aria-label="Daily attendance"
        className="space-y-3 @[48rem]:space-y-0 @[48rem]:overflow-hidden @[48rem]:rounded-xl @[48rem]:border"
      >
        <div
          role="row"
          className="hidden grid-cols-[56px_minmax(120px,1fr)_240px_minmax(160px,1fr)] gap-4 bg-slate-50 p-4 text-sm font-medium text-muted-foreground @[48rem]:grid"
        >
          {["Roll", "Student", "Status", "Note"].map((title) => (
            <div role="columnheader" key={title}>
              {title}
            </div>
          ))}
        </div>
        {sheet.students.map((student, index) => (
          <div
            key={student.studentId}
            ref={(node) => {
              refs.current[index] = node;
            }}
            role="row"
            tabIndex={0}
            aria-label={`Attendance for ${student.name}`}
            data-testid={`mark-row-${student.studentId}`}
            className={`grid grid-cols-[40px_1fr] gap-3 rounded-xl border bg-white p-4 outline-none focus-visible:ring-2 focus-visible:ring-primary @[48rem]:grid-cols-[56px_minmax(120px,1fr)_240px_minmax(160px,1fr)] @[48rem]:items-center @[48rem]:gap-4 @[48rem]:rounded-none @[48rem]:border-0 @[48rem]:border-t ${attempted && rows[index]?.status === null ? "ring-1 ring-inset ring-amber-400" : ""}`}
            onKeyDown={(event) => {
              if (
                event.target instanceof HTMLElement &&
                (event.target.matches("input,textarea,select") ||
                  event.target.isContentEditable)
              )
                return;
              if (event.altKey || event.ctrlKey || event.metaKey) return;
              const target =
                event.key === "ArrowDown"
                  ? Math.min(index + 1, rows.length - 1)
                  : event.key === "ArrowUp"
                    ? Math.max(0, index - 1)
                    : undefined;
              if (target !== undefined) {
                event.preventDefault();
                refs.current[target]?.focus();
                refs.current[target]?.scrollIntoView({ block: "nearest" });
              }
              const status = keyStatus(event.key);
              if (status && allowed && !pending) {
                event.preventDefault();
                setStatus(index, status);
              }
            }}
          >
            <div role="cell" className="text-sm text-muted-foreground">
              {student.rollNo ?? "—"}
            </div>
            <div role="cell">
              <strong className="text-sm">{student.name}</strong>
              {student.isMarked && (
                <span
                  className="mt-1 block text-xs text-muted-foreground"
                  title="Previously saved. The person and time of marking are unavailable."
                >
                  Already marked
                </span>
              )}
              {attempted && rows[index]?.status === null && (
                <p className="mt-1 text-xs text-amber-800">
                  Unmarked · omitted from save
                </p>
              )}
            </div>
            <div role="cell" className="col-span-2 @[48rem]:col-span-1">
              {allowed ? (
                <div
                  role="group"
                  aria-label={`Status for ${student.name}`}
                  className="flex gap-1"
                >
                  {statusOrder.map((status) => (
                    <button
                      key={status}
                      type="button"
                      aria-label={`${statusInfo[status].label} for ${student.name}`}
                      aria-pressed={rows[index]?.status === status}
                      title={`${statusInfo[status].label}${status === "LATE" ? " (T)" : ""}`}
                      disabled={pending}
                      onClick={() => setStatus(index, status)}
                      className={`min-h-11 flex-1 rounded-lg border text-sm font-semibold transition-colors disabled:opacity-60 ${rows[index]?.status === status ? statusTone(status) + " ring-1 ring-current" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}
                    >
                      {statusInfo[status].short}
                    </button>
                  ))}
                </div>
              ) : (
                <StatusChip status={student.status} />
              )}
              {form.formState.errors.entries?.[index]?.status?.message && (
                <p role="alert" className="text-sm text-destructive">
                  {form.formState.errors.entries[index]?.status?.message}
                </p>
              )}
            </div>
            <div role="cell" className="col-span-2 @[48rem]:col-span-1">
              {allowed ? (
                <Input
                  aria-label={`Note for ${student.name}`}
                  placeholder="Note (optional)"
                  maxLength={200}
                  disabled={pending}
                  {...form.register(`entries.${index}.note`)}
                />
              ) : (
                <span className="text-sm text-muted-foreground">
                  {student.note || "—"}
                </span>
              )}
              {form.formState.errors.entries?.[index]?.note?.message && (
                <p role="alert" className="text-sm text-destructive">
                  {form.formState.errors.entries[index]?.note?.message}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
      {allowed && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            {missing > 0 && attempted && (
              <p role="alert" className="text-sm text-amber-800">
                {missing} students have no status. Their saved records, if any,
                will remain unchanged.
              </p>
            )}
            {emptyError && (
              <p role="alert" className="text-sm text-destructive">
                {emptyError}
              </p>
            )}
          </div>
          <Button type="submit" disabled={pending} loading={pending}>
            {"Save attendance"}
          </Button>
        </div>
      )}
      <ConfirmDialog
        open={allowed && confirm}
        onOpenChange={setConfirm}
        title={`Save without marking ${missing} students?`}
        description="Only selected statuses will be sent. Omitted students remain unmarked, or keep any previously saved marks. You can mark them later."
        confirmLabel="Save marked students"
        destructive={false}
        pending={pending}
        onConfirm={() => void submit()}
      />
    </form>
  );
}
