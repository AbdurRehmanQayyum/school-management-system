"use client";
import { useState, type ReactNode } from "react";
import { useSession } from "next-auth/react";
import { canMarkAttendance } from "@/components/features/attendance/roles";
import { FormField } from "@/components/shared/FormField";
import { SelectField } from "@/components/shared/SelectField";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { LedgerFilters } from "@/types/finance";
import { financeMoney } from "./format";
import { ledgerRangeSchema } from "./validation";

export const useCanManageFinance = () =>
  canMarkAttendance(useSession().data?.user.role);
export function FinanceMoney({
  value,
  net = false,
}: {
  value: number;
  net?: boolean;
}) {
  return (
    <span
      className={cn(
        "whitespace-nowrap font-medium tabular-nums",
        value < 0
          ? "text-red-700"
          : net && value > 0
            ? "text-emerald-800"
            : "text-inherit",
      )}
    >
      {financeMoney(value)}
    </span>
  );
}
export function FinanceDialog({
  title,
  description,
  onClose,
  children,
}: {
  title: string;
  description: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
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
export function LedgerFiltersForm({
  filters,
  onApply,
  categories,
}: {
  filters: LedgerFilters;
  onApply: (filters: LedgerFilters) => void;
  categories?: { id: string; name: string }[];
}) {
  const [from, setFrom] = useState(filters.from ?? ""),
    [to, setTo] = useState(filters.to ?? ""),
    [categoryId, setCategoryId] = useState(filters.categoryId ?? "ALL"),
    [error, setError] = useState("");
  return (
    <form
      noValidate
      className="mb-6 flex flex-wrap items-end gap-4 rounded-xl border bg-white p-4 [&>div]:min-w-40 [&>div]:flex-1"
      onSubmit={(event) => {
        event.preventDefault();
        const result = ledgerRangeSchema.safeParse({ from, to });
        if (!result.success) {
          setError(result.error.issues[0].message);
          return;
        }
        setError("");
        onApply({
          from: from || undefined,
          to: to || undefined,
          categoryId: categoryId === "ALL" ? undefined : categoryId,
          page: 1,
          pageSize: filters.pageSize,
        });
      }}
    >
      {categories && (
        <FormField id="filter-category" label="Category">
          <SelectField
            id="filter-category"
            label="Category"
            value={categoryId}
            onChange={setCategoryId}
            options={[
              { value: "ALL", label: "All categories" },
              ...categories.map((category) => ({
                value: category.id,
                label: category.name,
              })),
            ]}
          />
        </FormField>
      )}
      <FormField id="filter-from" label="From">
        <Input
          id="filter-from"
          type="date"
          value={from}
          onChange={(event) => setFrom(event.target.value)}
        />
      </FormField>
      <FormField id="filter-to" label="To" error={error}>
        <Input
          id="filter-to"
          type="date"
          value={to}
          onChange={(event) => setTo(event.target.value)}
        />
      </FormField>
      <Button type="submit" variant="outline">
        Apply filters
      </Button>
    </form>
  );
}
