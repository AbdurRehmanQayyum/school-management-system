"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable } from "@/components/shared/DataTable";
import { ErrorState } from "@/components/shared/ErrorState";
import {
  useAllDefaulters,
  useDefaulters,
  useFeeClasses,
  useFeeRolls,
  useFeeSchool,
} from "@/hooks/use-fees";
import { feeDate, money, period, today, totalMoney } from "@/lib/fees/money";
import { ClassSelect, FeeFilters, FilterField } from "./FeesShared";
import { PeriodFilters } from "./BillsPage";
import { PrintOverlay } from "./print/PrintOverlay";
import { DefaultersSheet } from "./print/FeeSheets";
import type { DefaulterFilters } from "@/types/fees";
export function DefaultersPage() {
  const [filters, setFilters] = useState<DefaulterFilters>({
    asOf: today(),
    page: 1,
    pageSize: 20,
  });
  const update = (next: Partial<DefaulterFilters>) =>
    setFilters((current) => ({ ...current, ...next, page: 1 }));
  const query = useDefaulters(filters);
  const all = useAllDefaulters(filters);
  const school = useFeeSchool();
  const classes = useFeeClasses();
  const rolls = useFeeRolls();
  const [print, setPrint] = useState(false);
  const rollMap = new Map(
    rolls.data?.map((student) => [student.id, student.rollNo]),
  );
  const error = query.error ?? all.error ?? rolls.error ?? school.error;
  const scope = `${filters.classId ? (classes.data?.find((item) => item.id === filters.classId)?.name ?? "Selected class") : "All classes"} · ${
    filters.month
      ? period(filters.year ?? new Date().getFullYear(), filters.month)
          .replace(filters.year ? "" : String(new Date().getFullYear()), "")
          .trim()
      : "All months"
  }${filters.year && !filters.month ? ` · ${filters.year}` : ""} · As of ${feeDate(filters.asOf)}`;
  return (
    <>
      <PageHeader
        eyebrow="School-wide fees"
        title="Defaulters"
        description="Overdue balances, highest first. Totals cover every student matching your filters."
        action={
          <Button
            variant="outline"
            disabled={
              !all.data || !school.data || !rolls.data || Boolean(error)
            }
            onClick={() => setPrint(true)}
          >
            Print report
          </Button>
        }
      />
      <FeeFilters>
        <FilterField label="Class">
          <ClassSelect
            value={filters.classId ?? ""}
            onChange={(classId) => update({ classId: classId || undefined })}
          />
        </FilterField>
        <PeriodFilters
          year={filters.year}
          month={filters.month}
          onChange={update}
        />
        <FilterField label="As of">
          <Input
            aria-label="As of date"
            type="date"
            value={filters.asOf ?? ""}
            onChange={(event) =>
              update({ asOf: event.target.value || today() })
            }
          />
        </FilterField>
      </FeeFilters>
      {error ? (
        <ErrorState
          error={error}
          retry={() => {
            void query.refetch();
            void all.refetch();
            void rolls.refetch();
            void school.refetch();
          }}
        />
      ) : (
        <>
          <DataTable
            items={(query.data?.items ?? []).map((row) => ({
              ...row,
              id: row.student.id,
            }))}
            loading={query.isPending || rolls.isPending}
            emptyTitle="No overdue balances"
            emptyDescription="No students match this report's filters."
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
                cell: (row) => (
                  <span>
                    <strong className="block">{row.student.name}</strong>
                    <span className="text-muted-foreground">
                      {row.student.className} · {row.student.sectionName} · Roll{" "}
                      {rollMap.get(row.student.id) ?? "—"}
                    </span>
                  </span>
                ),
              },
              {
                id: "count",
                header: "Overdue bills",
                cell: (row) => row.overdueCount,
              },
              {
                id: "due",
                header: "Total due",
                cell: (row) => <strong>{money(row.totalDue)}</strong>,
              },
              {
                id: "oldest",
                header: "Oldest due date",
                cell: (row) => feeDate(row.oldestDueDate),
              },
            ]}
          />
          <div
            data-testid="defaulters-totals"
            className="mt-4 flex flex-wrap justify-between gap-3 rounded-xl border bg-white p-5 font-semibold"
            aria-live="polite"
          >
            {all.isPending ? (
              <span>Loading filtered totals…</span>
            ) : (
              <>
                <span>
                  {all.data?.length ?? 0} students across all filtered pages
                </span>
                <span>
                  Total due:{" "}
                  {money(
                    totalMoney((all.data ?? []).map((row) => row.totalDue)),
                  )}
                </span>
              </>
            )}
          </div>
        </>
      )}
      {print && all.data && school.data && (
        <PrintOverlay title="Defaulters report" onClose={() => setPrint(false)}>
          <DefaultersSheet
            rows={all.data}
            school={school.data}
            rolls={rollMap}
            scope={scope}
          />
        </PrintOverlay>
      )}
    </>
  );
}
