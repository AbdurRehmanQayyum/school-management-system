"use client";
import { useEffect, useState, type ReactNode } from "react";
import { useSession } from "next-auth/react";
import { SelectField } from "@/components/shared/SelectField";
import { Input } from "@/components/ui/input";
import { StatusBadge as SharedStatusBadge } from "@/components/shared/StatusBadge";
import { statusTone } from "@/components/shared/status";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useAttendanceClasses, useAttendanceSections } from "./data";
import { canMarkAttendance } from "./roles";
import { months, percentageLabel, statusInfo, statusOrder } from "./format";
import type { AttendanceStatus, AttendanceTotals } from "@/types/attendance";
export const useCanMarkAttendance = () =>
  canMarkAttendance(useSession().data?.user.role);
export function useAttendanceGroup() {
  const classes = useAttendanceClasses();
  const [classId, setClassId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const sections = useAttendanceSections(classId);
  useEffect(() => {
    if (
      classes.data?.length &&
      !classes.data.some((item) => item.id === classId)
    ) {
      setClassId(classes.data[0].id);
      setSectionId("");
    }
  }, [classes.data, classId]);
  useEffect(() => {
    if (sections.data && !sections.data.some((item) => item.id === sectionId))
      setSectionId(sections.data[0]?.id ?? "");
  }, [sections.data, sectionId]);
  return {
    classId,
    sectionId,
    classes,
    sections,
    setClassId: (id: string) => {
      setClassId(id);
      setSectionId("");
    },
    setSectionId,
    error: classes.error ?? sections.error,
  };
}
export function AttendanceFilters({ children }: { children: ReactNode }) {
  return (
    <details open className="mb-6 rounded-xl border bg-white p-4">
      <summary className="mb-3 cursor-pointer text-sm font-medium md:hidden">
        Filters
      </summary>
      <div className="grid gap-4 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end [&>div]:min-w-36 [&>div]:flex-1">
        {children}
      </div>
    </details>
  );
}
export function FilterField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div>
      <p className="mb-2 text-sm font-medium text-muted-foreground">{label}</p>
      {children}
    </div>
  );
}
export function AttendanceClassSelect({
  value,
  onChange,
  optional = false,
  disabled = false,
}: {
  value: string;
  onChange: (value: string) => void;
  optional?: boolean;
  disabled?: boolean;
}) {
  const query = useAttendanceClasses();
  return (
    <div>
      <SelectField
        label="Class"
        value={value || (optional ? "ALL" : "")}
        onChange={(id) => onChange(id === "ALL" ? "" : id)}
        placeholder={query.isPending ? "Loading classes…" : "Choose class"}
        disabled={disabled || query.isPending}
        options={[
          ...(optional ? [{ value: "ALL", label: "All classes" }] : []),
          ...(query.data ?? []).map((item) => ({
            value: item.id,
            label: item.name,
          })),
        ]}
      />
      {query.isError && (
        <p role="alert" className="mt-1 text-sm text-destructive">
          Classes could not be loaded.
        </p>
      )}
    </div>
  );
}
export function GroupSelectors({
  group,
  disabled = false,
}: {
  group: ReturnType<typeof useAttendanceGroup>;
  disabled?: boolean;
}) {
  return (
    <>
      <FilterField label="Class">
        <AttendanceClassSelect
          value={group.classId}
          onChange={group.setClassId}
          disabled={disabled}
        />
      </FilterField>
      <FilterField label="Section">
        <SelectField
          label="Section"
          value={group.sectionId}
          onChange={group.setSectionId}
          placeholder={
            group.sections.isFetching ? "Loading sections…" : "Choose section"
          }
          disabled={disabled || !group.classId || group.sections.isPending}
          options={(group.sections.data ?? []).map((item) => ({
            value: item.id,
            label: item.name,
          }))}
        />
      </FilterField>
    </>
  );
}
export function MonthYearFields({
  year,
  month,
  onYear,
  onMonth,
  allowYear = false,
}: {
  year: number;
  month?: number;
  onYear: (year: number) => void;
  onMonth: (month?: number) => void;
  allowYear?: boolean;
}) {
  return (
    <>
      <FilterField label="Month">
        <SelectField
          label="Month"
          value={month ? String(month) : "ALL"}
          onChange={(value) =>
            onMonth(value === "ALL" ? undefined : Number(value))
          }
          options={[
            ...(allowYear ? [{ value: "ALL", label: "Whole year" }] : []),
            ...months,
          ]}
        />
      </FilterField>
      <FilterField label="Year">
        <Input
          aria-label="Year"
          type="number"
          min="1"
          max="9999"
          value={Number.isNaN(year) ? "" : year}
          onChange={(event) => onYear(event.target.valueAsNumber)}
        />
      </FilterField>
    </>
  );
}
export function StatusChip({ status }: { status: AttendanceStatus | null }) {
  return status ? (
    <SharedStatusBadge status={status}>
      {statusInfo[status].label}
    </SharedStatusBadge>
  ) : (
    <span className="text-muted-foreground">Unmarked</span>
  );
}
export function Percentage({
  value,
  threshold = 75,
}: {
  value: number;
  threshold?: number;
}) {
  return (
    <span
      className={
        value < threshold
          ? "font-semibold text-red-700"
          : "font-semibold text-emerald-800"
      }
      title={`Below ${threshold}% is low attendance. Present and Late count as attended.`}
    >
      {percentageLabel(value)}
    </span>
  );
}
export function TotalsCards({
  totals,
  percentage,
}: {
  totals: AttendanceTotals;
  percentage: number;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
      {statusOrder.map((status) => (
        <div
          key={status}
          className={`rounded-xl border p-4 ${statusTone(status)}`}
        >
          <p className="text-sm">{statusInfo[status].label}</p>
          <p className="mt-1 text-2xl font-semibold">
            {totals[statusInfo[status].field]}
          </p>
        </div>
      ))}
      <div className="col-span-2 rounded-xl border bg-white p-4 sm:col-span-1">
        <p className="text-sm text-muted-foreground">Attendance</p>
        <p className="mt-1 text-2xl">
          <Percentage value={percentage} />
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {totals.markedDays} marked days
        </p>
      </div>
    </div>
  );
}
export function AttendanceDialog({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-dvh overflow-y-auto max-sm:inset-0 max-sm:h-dvh max-sm:max-w-full max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-none sm:max-h-[90dvh] sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Present and Late count as attended. Leave remains in the marked-day
            total.
          </DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
