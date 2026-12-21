"use client";
import { useState } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { FormField } from "@/components/shared/FormField";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAttendanceSchool } from "@/components/features/attendance/data";
import { useProfitLoss } from "./data";
import { currentPeriod } from "./format";
import { financeYearSchema } from "./validation";
import { ProfitLossTable } from "./ProfitLossTable";
import { ProfitLossPrint } from "./ProfitLossPrint";
export default function ProfitLossPage() {
  const [year, setYear] = useState(currentPeriod().year),
    [draft, setDraft] = useState(String(year)),
    [error, setError] = useState(""),
    [print, setPrint] = useState(false);
  const query = useProfitLoss(year),
    school = useAttendanceSchool();
  const report = query.data;
  return (
    <>
      <PageHeader
        eyebrow="Finance"
        title="Profit & Loss"
        description="Compare income and expenses across every month of the year."
        action={
          <Button
            variant="outline"
            disabled={!report || !school.data || query.isFetching}
            onClick={() => setPrint(true)}
          >
            Print Report
          </Button>
        }
      />
      <form
        noValidate
        className="mb-6 flex flex-wrap items-end gap-4 rounded-xl border bg-white p-4"
        onSubmit={(event) => {
          event.preventDefault();
          const result = financeYearSchema.safeParse(Number(draft));
          if (!result.success) {
            setError(result.error.issues[0].message);
            return;
          }
          setError("");
          setYear(result.data);
        }}
      >
        <FormField id="profit-year" label="Year" error={error}>
          <Input
            id="profit-year"
            type="number"
            min="1"
            max="9999"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
        </FormField>
        <Button type="submit" variant="outline">
          Apply year
        </Button>
      </form>
      {query.error ? (
        <ErrorState error={query.error} retry={() => void query.refetch()} />
      ) : query.isPending ? (
        <LoadingSkeleton />
      ) : (
        report && (
          <>
            <h2 className="mb-4 text-lg font-semibold">
              January–December {report.year}
            </h2>
            {report.totals.feeCollection === 0 &&
              report.totals.otherIncome === 0 &&
              report.totals.expenses === 0 && (
                <p
                  role="status"
                  className="mb-4 rounded-xl border bg-slate-50 p-4 text-sm text-muted-foreground"
                >
                  No financial activity in {report.year}. All twelve months are
                  shown below.
                </p>
              )}
            <div className="overflow-x-auto rounded-xl border bg-white">
              <ProfitLossTable report={report} />
            </div>
          </>
        )
      )}
      {school.error && (
        <div className="mt-5">
          <ErrorState
            error={school.error}
            retry={() => void school.refetch()}
          />
        </div>
      )}
      {print && report && school.data && (
        <ProfitLossPrint
          report={report}
          school={school.data}
          onClose={() => setPrint(false)}
        />
      )}
    </>
  );
}
