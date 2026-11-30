"use client";
import { useEffect, useState, type ReactNode } from "react";
import { useSession } from "next-auth/react";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { SelectField } from "@/components/shared/SelectField";
import { useFeeClasses, useFeeStudentSearch } from "@/hooks/use-fees";
import { canManageFees } from "@/lib/fees/money";
import type { BillStatus } from "@/types/fees";

export function useFeePermission() {
  return canManageFees(useSession().data?.user.role);
}
export const monthOptions = Array.from({ length: 12 }, (_, i) => ({
  value: String(i + 1),
  label: new Intl.DateTimeFormat("en-GB", {
    month: "long",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(2026, i, 1))),
}));
export const statusLabels: Record<BillStatus, string> = {
  UNPAID: "Unpaid",
  PARTIALLY_PAID: "Partially paid",
  PAID: "Paid",
  WAIVED: "Waived",
};
export function StatusBadge({ status }: { status: BillStatus }) {
  const color = {
    UNPAID: "border-amber-200 bg-amber-50 text-amber-800",
    PARTIALLY_PAID: "border-orange-200 bg-orange-50 text-orange-800",
    PAID: "border-emerald-200 bg-emerald-50 text-emerald-800",
    WAIVED: "border-slate-200 bg-slate-100 text-slate-600",
  };
  return (
    <Badge variant="outline" className={color[status]}>
      {statusLabels[status]}
    </Badge>
  );
}
export function FrequencyBadge({
  frequency,
}: {
  frequency: "ONE_TIME" | "MONTHLY";
}) {
  return (
    <Badge variant="secondary">
      {frequency === "MONTHLY" ? "Monthly" : "One-time"}
    </Badge>
  );
}
export function FeeDialog({
  title,
  description,
  onClose,
  pending,
  children,
}: {
  title: string;
  description: string;
  onClose: () => void;
  pending?: boolean;
  children: ReactNode;
}) {
  return (
    <Dialog open onOpenChange={(value) => !value && !pending && onClose()}>
      <DialogContent className="max-h-dvh overflow-y-auto max-sm:inset-0 max-sm:h-dvh max-sm:max-w-full max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-none sm:max-h-[90dvh] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
export function FeeFilters({ children }: { children: ReactNode }) {
  return (
    <details open className="mb-5 rounded-xl border bg-white p-4">
      <summary className="mb-3 cursor-pointer text-sm font-medium md:hidden">
        Filters
      </summary>
      <div className="grid gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end [&>div]:min-w-36 [&>div]:flex-1">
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
export function ClassSelect({
  value,
  onChange,
  id,
  label = "Filter by class",
  optional = true,
}: {
  value: string;
  onChange: (value: string) => void;
  id?: string;
  label?: string;
  optional?: boolean;
}) {
  const classes = useFeeClasses();
  return (
    <>
      <SelectField
        id={id}
        label={label}
        value={value || "ALL"}
        onChange={(value) => onChange(value === "ALL" ? "" : value)}
        options={[
          ...(optional ? [{ value: "ALL", label: "All classes" }] : []),
          ...(classes.data ?? []).map((item) => ({
            value: item.id,
            label: item.name,
          })),
        ]}
        disabled={classes.isPending}
      />
      {classes.isError && (
        <p role="alert" className="mt-1 text-sm text-destructive">
          Classes could not be loaded.
        </p>
      )}
    </>
  );
}
export function StudentPicker({
  value,
  onChange,
  id = "fee-student",
}: {
  value: string;
  onChange: (id: string) => void;
  id?: string;
}) {
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [selected, setSelected] = useState<{
    value: string;
    label: string;
  } | null>(null);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);
  const students = useFeeStudentSearch(debounced);
  const options = (students.data?.items ?? []).map((student) => ({
    value: student.id,
    label: `${student.name} · ${student.admissionNo}`,
  }));
  if (selected && !options.some((option) => option.value === selected.value))
    options.unshift(selected);
  return (
    <div className="space-y-2">
      <Input
        aria-label="Search students"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Search name or admission number"
        className="h-11"
      />
      <SelectField
        id={id}
        label="Student"
        value={value}
        onChange={(id) => {
          setSelected(options.find((option) => option.value === id) ?? null);
          onChange(id);
        }}
        options={options}
        placeholder={
          students.isPending ? "Loading students…" : "Choose a student"
        }
        disabled={students.isPending}
      />
      {students.isError ? (
        <p role="alert" className="text-sm text-destructive">
          Students could not be loaded. Try another search.
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">
          Showing up to 20 matching students from your school.
        </p>
      )}
    </div>
  );
}
