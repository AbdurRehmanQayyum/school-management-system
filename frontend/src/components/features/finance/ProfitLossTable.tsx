"use client";
import type { ProfitLoss } from "@/types/finance";
import { FinanceMoney } from "./Shared";
import { monthName, totalIncome } from "./format";
import "./finance.css";
export function ProfitLossTable({
  report,
  print = false,
}: {
  report: ProfitLoss;
  print?: boolean;
}) {
  const largest = Math.max(1, ...report.months.map((row) => Math.abs(row.net)));
  return (
    <table className="finance-profit-table" aria-label="Profit and loss">
      <thead>
        <tr>
          {[
            "Month",
            "Fee Collection",
            "Other Income",
            "Total Income",
            "Expenses",
            "Net",
          ].map((label) => (
            <th key={label} scope="col">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {report.months.map((row) => (
          <tr key={row.month}>
            <th scope="row">{monthName(row.month)}</th>
            <td>
              <FinanceMoney value={row.feeCollection} />
            </td>
            <td>
              <FinanceMoney value={row.otherIncome} />
            </td>
            <td>
              <FinanceMoney value={totalIncome(row)} />
            </td>
            <td>
              <FinanceMoney value={row.expenses} />
            </td>
            <td>
              <FinanceMoney value={row.net} net />
              {!print && (
                <div
                  className="mt-2 h-1 overflow-hidden rounded bg-slate-100"
                  aria-hidden="true"
                >
                  <div
                    className={
                      row.net < 0
                        ? "h-full bg-red-500"
                        : "h-full bg-emerald-600"
                    }
                    style={{ width: `${(Math.abs(row.net) / largest) * 100}%` }}
                  />
                </div>
              )}
            </td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <th scope="row">Totals</th>
          <td>
            <FinanceMoney value={report.totals.feeCollection} />
          </td>
          <td>
            <FinanceMoney value={report.totals.otherIncome} />
          </td>
          <td>
            <FinanceMoney value={totalIncome(report.totals)} />
          </td>
          <td>
            <FinanceMoney value={report.totals.expenses} />
          </td>
          <td>
            <FinanceMoney value={report.totals.net} net />
          </td>
        </tr>
      </tfoot>
    </table>
  );
}
