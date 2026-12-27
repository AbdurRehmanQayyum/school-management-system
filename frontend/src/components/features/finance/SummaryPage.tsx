"use client";
import { useState } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { FormField } from "@/components/shared/FormField";
import { SelectField } from "@/components/shared/SelectField";
import { ErrorState } from "@/components/shared/ErrorState";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import type { SummaryRange } from "@/types/finance";
import { useFinanceSummary } from "./data";
import { currentPeriod, financeDate, monthOptions, todayUTC } from "./format";
import { customRangeSchema, monthRangeSchema } from "./validation";
import { FinanceMoney } from "./Shared";

export default function SummaryPage() {
  const initial = currentPeriod();
  const [mode, setMode] = useState("month"),
    [year, setYear] = useState(String(initial.year)),
    [month, setMonth] = useState(String(initial.month)),
    [from, setFrom] = useState(
      `${initial.year}-${String(initial.month).padStart(2, "0")}-01`,
    ),
    [to, setTo] = useState(todayUTC()),
    [error, setError] = useState("");
  const [range, setRange] = useState<SummaryRange>(initial),
    query = useFinanceSummary(range);
  const report = query.data;
  return (
    <>
      <PageHeader
        eyebrow="Finance"
        title="Finance Summary"
        description="See fee collections, other income and expenses for the period you choose."
      />
      <form
        noValidate
        className="mb-6 flex flex-wrap items-end gap-4 rounded-xl border bg-white p-4 [&>div]:min-w-40 [&>div]:flex-1"
        onSubmit={(event) => {
          event.preventDefault();
          const result =
            mode === "month"
              ? monthRangeSchema.safeParse({
                  year: Number(year),
                  month: Number(month),
                })
              : customRangeSchema.safeParse({ from, to });
          if (!result.success) {
            setError(result.error.issues[0].message);
            return;
          }
          setError("");
          setRange(result.data);
        }}
      >
        <FormField id="summary-mode" label="Range">
          <SelectField
            id="summary-mode"
            label="Range"
            value={mode}
            onChange={(value) => {
              setMode(value);
              setError("");
            }}
            options={[
              { value: "month", label: "Month" },
              { value: "custom", label: "Custom dates" },
            ]}
          />
        </FormField>
        {mode === "month" ? (
          <>
            <FormField id="summary-year" label="Year">
              <Input
                id="summary-year"
                type="number"
                min="1"
                max="9999"
                value={year}
                onChange={(event) => setYear(event.target.value)}
              />
            </FormField>
            <FormField id="summary-month" label="Month">
              <SelectField
                id="summary-month"
                label="Month"
                value={month}
                onChange={setMonth}
                options={monthOptions}
              />
            </FormField>
          </>
        ) : (
          <>
            <FormField id="summary-from" label="From">
              <Input
                id="summary-from"
                type="date"
                value={from}
                onChange={(event) => setFrom(event.target.value)}
              />
            </FormField>
            <FormField id="summary-to" label="To">
              <Input
                id="summary-to"
                type="date"
                value={to}
                onChange={(event) => setTo(event.target.value)}
              />
            </FormField>
          </>
        )}
        <Button type="submit">Apply range</Button>
        {error && (
          <p role="alert" className="w-full text-sm text-red-700">
            {error}
          </p>
        )}
      </form>
      {query.error ? (
        <ErrorState error={query.error} retry={() => void query.refetch()} />
      ) : query.isPending ? (
        <LoadingSkeleton variant="cards" />
      ) : (
        report && (
          <>
            <p className="mb-4 text-sm text-muted-foreground">
              Showing {financeDate(report.from)} – {financeDate(report.to)}
            </p>
            <div className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
              {[
                { label: "Fee Collection", value: report.income.feeCollection },
                { label: "Other Income", value: report.income.otherIncome },
                { label: "Total Income", value: report.income.total },
                { label: "Total Expenses", value: report.expenses.total },
                { label: "Net", value: report.net },
              ].map((card) => (
                <section
                  key={card.label}
                  aria-label={card.label}
                  className={`stat-card min-w-0 rounded-xl border p-5 ${card.label === "Net" && card.value < 0 ? "border-red-200 bg-red-50" : "bg-white"}`}
                >
                  <h2 className="mb-3 text-sm font-medium text-muted-foreground">
                    {card.label}
                  </h2>
                  <p className="overflow-x-auto text-lg font-semibold">
                    <FinanceMoney
                      value={card.value}
                      net={card.label === "Net"}
                    />
                  </p>
                  {card.label === "Net" && (
                    <p className="mt-2 text-sm text-muted-foreground">
                      {card.value < 0
                        ? "Expenses exceed income"
                        : card.value > 0
                          ? "Income exceeds expenses"
                          : "Income and expenses balance"}
                    </p>
                  )}
                </section>
              ))}
            </div>
            {report.income.total === 0 && report.expenses.total === 0 && (
              <EmptyState
                title="No activity in this period"
                description="Fee payments, non-fee income and expenses will appear here when recorded."
              />
            )}
            <section
              className="rounded-xl border bg-white p-6"
              aria-label="Expense breakdown"
            >
              <h2 className="text-lg font-semibold">Expense breakdown</h2>
              <p className="mb-5 mt-1 text-sm text-muted-foreground">
                Recorded expenses by category for this period.
              </p>
              {report.expenses.byCategory.length ? (
                <div className="space-y-5">
                  {report.expenses.byCategory.map((category) => (
                    <div key={category.categoryId}>
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <Badge variant="outline">{category.name}</Badge>
                        <FinanceMoney value={category.total} />
                      </div>
                      <div
                        className="h-2 overflow-hidden rounded-full bg-slate-100"
                        aria-hidden="true"
                      >
                        <div
                          className="h-full rounded-full bg-blue-600"
                          style={{
                            width: `${report.expenses.total > 0 ? (category.total / report.expenses.total) * 100 : 0}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No expenses recorded for this period.
                </p>
              )}
            </section>
          </>
        )
      )}
    </>
  );
}
