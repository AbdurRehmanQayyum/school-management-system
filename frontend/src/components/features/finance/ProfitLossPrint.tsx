"use client";
import { PrintOverlay } from "@/components/features/fees/print/PrintOverlay";
import type { SchoolSettings } from "@/types/api";
import type { ProfitLoss } from "@/types/finance";
import { ProfitLossTable } from "./ProfitLossTable";
import { financeDate, todayUTC } from "./format";
import "./finance-print.css";
export function ProfitLossPrint({
  report,
  school,
  onClose,
}: {
  report: ProfitLoss;
  school: SchoolSettings;
  onClose: () => void;
}) {
  return (
    <PrintOverlay
      title="Profit & Loss Report"
      paperLabel="A4 portrait · 8 mm margins · repeating table headers"
      onClose={onClose}
    >
      <article
        className="finance-profit-paper"
        aria-label={`Profit and loss report for ${report.year}`}
      >
        <header className="finance-print-heading">
          <div>
            <h2>{school.name}</h2>
            <p>School code: {school.code}</p>
            {school.address && <p>{school.address}</p>}
          </div>
          <div>
            <h3>PROFIT &amp; LOSS</h3>
            <p>Year {report.year}</p>
            <p>Issued {financeDate(todayUTC())}</p>
          </div>
        </header>
        <ProfitLossTable report={report} print />
        <p className="finance-print-note">
          Fee collection is based on received payments. Other income and
          expenses use their transaction dates. All amounts are in PKR.
        </p>
        <footer className="finance-print-signatures">
          <span>Prepared By</span>
          <span>Principal</span>
        </footer>
      </article>
    </PrintOverlay>
  );
}
