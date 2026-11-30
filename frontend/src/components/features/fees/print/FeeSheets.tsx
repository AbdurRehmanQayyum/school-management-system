import { Fragment } from "react";
import type { SchoolSettings } from "@/types/api";
import type { BillDetail, Defaulter, FeeStudent, Payment } from "@/types/fees";
import {
  amountInWords,
  balance,
  feeDate,
  money,
  period,
  totalMoney,
} from "@/lib/fees/money";
const methods = {
  CASH: "Cash",
  BANK: "Bank",
  CHEQUE: "Cheque",
  ONLINE: "Online",
};
function SchoolHeading({
  school,
  copy,
  title,
}: {
  school: SchoolSettings;
  copy: string;
  title: string;
}) {
  return (
    <header className="fee-print-heading">
      <div>
        <h2>{school.name}</h2>
        <p>
          {school.code}
          {school.phone ? ` · ${school.phone}` : ""}
        </p>
        {school.address && <p>{school.address}</p>}
      </div>
      <div className="fee-number">
        <h3>{title}</h3>
        <strong>{copy}</strong>
      </div>
    </header>
  );
}
function StudentInfo({
  student,
  rollNo,
}: {
  student: FeeStudent;
  rollNo: number | null;
}) {
  return (
    <div className="fee-print-student">
      <span>
        <b>Student:</b> {student.name}
      </span>
      <span>
        <b>Father:</b> {student.fatherName}
      </span>
      <span>
        <b>Class:</b> {student.className} · {student.sectionName}
      </span>
      <span>
        <b>Roll no.:</b> {rollNo ?? "—"} · <b>Admission:</b>{" "}
        {student.admissionNo}
      </span>
    </div>
  );
}
export function BillSheet({
  detail,
  school,
  rollNo,
}: {
  detail: BillDetail;
  school: SchoolSettings;
  rollNo: number | null;
}) {
  const { bill, items } = detail;
  return (
    <article
      className="fee-sheet fee-bill-sheet"
      aria-label="Three-copy fee bill"
    >
      {["Parent Copy", "School Copy", "Accounts Copy"].map((copy, index) => (
        <Fragment key={copy}>
          {index > 0 && (
            <div className="fee-cut" aria-label="Cut line">
              --- cut here ---
            </div>
          )}
          <section className="fee-copy" aria-label={copy}>
            <SchoolHeading school={school} copy={copy} title="FEE BILL" />
            <div className="fee-print-student">
              <span>
                <b>Bill:</b> {bill.billNo}
              </span>
              <span>
                <b>Period:</b>{" "}
                {bill.frequency === "MONTHLY"
                  ? period(bill.year, bill.month)
                  : "One-time"}
              </span>
              <span>
                <b>Issued:</b> {feeDate(bill.createdAt)}
              </span>
              <span>
                <b>Due:</b> {feeDate(bill.dueDate)}
              </span>
            </div>
            <StudentInfo student={bill.student} rollNo={rollNo} />
            <table>
              <thead>
                <tr>
                  <th>Head</th>
                  <th className="fee-number">Amount</th>
                  <th className="fee-number">Discount</th>
                  <th className="fee-number">Net</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.headName}</td>
                    <td className="fee-number">{money(item.amount)}</td>
                    <td className="fee-number">{money(item.discountAmount)}</td>
                    <td className="fee-number">{money(item.netAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="fee-print-totals">
              <span>
                Gross: <b>{money(bill.grossAmount)}</b>
              </span>
              <span>
                Discount: <b>{money(bill.discountAmount)}</b>
              </span>
              <span>
                Net: <b>{money(bill.netAmount)}</b>
              </span>
              <span>
                Paid: <b>{money(bill.paidAmount)}</b>
              </span>
              <span>
                Balance: <b>{money(balance(bill))}</b>
              </span>
              <span>Status: {bill.status.replaceAll("_", " ")}</span>
            </div>
            <footer className="fee-print-signatures">
              <span>Parent signature</span>
              <span>Accounts signature</span>
            </footer>
          </section>
        </Fragment>
      ))}
    </article>
  );
}
export function ReceiptSheet({
  payment,
  school,
  rollNo,
  receiver,
}: {
  payment: Payment;
  school: SchoolSettings;
  rollNo: number | null;
  receiver: string;
}) {
  return (
    <article
      className="fee-sheet fee-receipt-sheet"
      aria-label="Two-copy payment receipt"
    >
      {["Parent Copy", "School Copy"].map((copy, index) => (
        <Fragment key={copy}>
          {index > 0 && (
            <div className="fee-cut" aria-label="Cut line">
              --- cut here ---
            </div>
          )}
          <section className="fee-copy" aria-label={copy}>
            <SchoolHeading
              school={school}
              copy={copy}
              title="PAYMENT RECEIPT"
            />
            <div className="fee-print-student">
              <span>
                <b>Receipt:</b> {payment.receiptNo}
              </span>
              <span>
                <b>Date:</b> {feeDate(payment.paidAt)}
              </span>
            </div>
            <StudentInfo student={payment.student} rollNo={rollNo} />
            <p className="fee-print-note">
              <b>Amount received:</b> {money(payment.amount)} ·{" "}
              {methods[payment.method]}
            </p>
            <p className="fee-print-note">{amountInWords(payment.amount)}</p>
            <table className="fee-print-note">
              <thead>
                <tr>
                  <th>Allocated to bill</th>
                  <th className="fee-number">Amount</th>
                </tr>
              </thead>
              <tbody>
                {payment.allocations.map((row) => (
                  <tr key={row.billId}>
                    <td>{row.billNo}</td>
                    <td className="fee-number">{money(row.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {payment.note && (
              <p className="fee-print-note">
                <b>Note:</b> {payment.note}
              </p>
            )}
            <p className="fee-print-note">
              <b>Received by:</b> {receiver}
            </p>
            <footer className="fee-print-signatures">
              <span>Parent signature</span>
              <span>Received-by signature</span>
            </footer>
          </section>
        </Fragment>
      ))}
    </article>
  );
}
export function DefaultersSheet({
  rows,
  school,
  rolls,
  scope,
}: {
  rows: Defaulter[];
  school: SchoolSettings;
  rolls: Map<string, number | null>;
  scope: string;
}) {
  return (
    <article
      className="fee-sheet fee-report-sheet"
      aria-label="Filtered defaulters report"
    >
      <SchoolHeading
        school={school}
        copy="Collections report"
        title="DEFAULTERS"
      />
      <p className="fee-print-note">{scope}</p>
      <table className="fee-print-note">
        <thead>
          <tr>
            <th>Student / father</th>
            <th>Class / roll</th>
            <th className="fee-number">Overdue bills</th>
            <th>Oldest due</th>
            <th className="fee-number">Total due</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.student.id}>
              <td>
                <b>{row.student.name}</b>
                <br />
                {row.student.fatherName}
              </td>
              <td>
                {row.student.className} · {row.student.sectionName}
                <br />
                Roll: {rolls.get(row.student.id) ?? "—"}
              </td>
              <td className="fee-number">{row.overdueCount}</td>
              <td>{feeDate(row.oldestDueDate)}</td>
              <td className="fee-number">{money(row.totalDue)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th colSpan={4}>{rows.length} students</th>
            <th className="fee-number">
              {money(totalMoney(rows.map((row) => row.totalDue)))}
            </th>
          </tr>
        </tfoot>
      </table>
    </article>
  );
}
