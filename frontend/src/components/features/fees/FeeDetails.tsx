"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/PageHeader";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { ErrorState } from "@/components/shared/ErrorState";
import {
  useBill,
  useFeeRolls,
  useFeeSchool,
  usePayment,
} from "@/hooks/use-fees";
import {
  amountInWords,
  balance,
  feeDate,
  money,
  period,
} from "@/lib/fees/money";
import { StatusBadge, useFeePermission } from "./FeesShared";
import { WaiveBillDialog } from "./BillsPage";
import { methodLabels } from "./PaymentsPage";
import { PrintOverlay } from "./print/PrintOverlay";
import { BillSheet, ReceiptSheet } from "./print/FeeSheets";
import type { FeeStudent } from "@/types/fees";

function StudentSummary({
  student,
  rollNo,
}: {
  student: FeeStudent;
  rollNo: number | null;
}) {
  return (
    <div className="grid gap-3 rounded-xl border bg-white p-5 sm:grid-cols-2 lg:grid-cols-4">
      <div>
        <p className="text-sm text-muted-foreground">Student</p>
        <strong>{student.name}</strong>
        <p className="text-sm">{student.admissionNo}</p>
      </div>
      <div>
        <p className="text-sm text-muted-foreground">Father</p>
        <strong>{student.fatherName}</strong>
      </div>
      <div>
        <p className="text-sm text-muted-foreground">Class / section</p>
        <strong>
          {student.className} · {student.sectionName}
        </strong>
      </div>
      <div>
        <p className="text-sm text-muted-foreground">Roll no.</p>
        <strong>{rollNo ?? "—"}</strong>
      </div>
    </div>
  );
}
export function ReceivedBy({ id }: { id: string | null }) {
  const session = useSession();
  return (
    <span>
      {!id
        ? "—"
        : session.data?.user.id === id
          ? session.data.user.username
          : id}
    </span>
  );
}
function PaymentReceiver({ paymentId }: { paymentId: string }) {
  const query = usePayment(paymentId);
  return query.isPending ? (
    <span>Loading…</span>
  ) : query.isError ? (
    <button
      className="text-destructive underline"
      onClick={() => void query.refetch()}
    >
      Retry receiver
    </button>
  ) : (
    <ReceivedBy id={query.data.receivedByUserId} />
  );
}
function usePrintView(path: string) {
  const params = useSearchParams();
  const router = useRouter();
  const [preview, setPreview] = useState(false);
  return {
    open: preview || params.get("print") === "1",
    show: () => setPreview(true),
    close: () => {
      setPreview(false);
      if (params.has("print")) router.replace(path, { scroll: false });
    },
  };
}
export function BillDetailPage({ id }: { id: string }) {
  const query = useBill(id);
  const school = useFeeSchool();
  const rolls = useFeeRolls();
  const allowed = useFeePermission();
  const [waive, setWaive] = useState(false);
  const print = usePrintView(`/dashboard/fees/bills/${id}`);
  if (query.isPending || school.isPending || rolls.isPending)
    return (
      <p role="status" className="animate-pulse rounded-xl border bg-white p-8">
        Loading bill…
      </p>
    );
  if (query.isError || school.isError || rolls.isError)
    return (
      <ErrorState
        error={query.error ?? school.error ?? rolls.error}
        retry={() => {
          void query.refetch();
          void school.refetch();
          void rolls.refetch();
        }}
      />
    );
  const { bill, items, allocations } = query.data;
  const rollNo =
    rolls.data.find((student) => student.id === bill.student.id)?.rollNo ??
    null;
  return (
    <>
      <Link
        className="mb-4 inline-block text-sm text-primary hover:underline"
        href="/dashboard/fees/bills"
      >
        ← All bills
      </Link>
      <PageHeader
        eyebrow={`${school.data.name} · ${school.data.code}`}
        title={bill.billNo}
        description={`${bill.frequency === "MONTHLY" ? period(bill.year, bill.month) : "One-time"} · Issued ${feeDate(bill.createdAt)} · Due ${feeDate(bill.dueDate)}`}
        action={
          <div className="flex gap-3">
            <Button variant="outline" onClick={print.show}>
              Print bill
            </Button>
            {allowed && !["PAID", "WAIVED"].includes(bill.status) && (
              <Button variant="outline" onClick={() => setWaive(true)}>
                Waive bill
              </Button>
            )}
          </div>
        }
      />
      <div className="mb-5">
        <StatusBadge status={bill.status} />
      </div>
      <StudentSummary student={bill.student} rollNo={rollNo} />
      <div className="my-6 overflow-x-auto rounded-xl border bg-white">
        <table className="w-full text-sm [&_th]:p-4 [&_th]:text-left [&_td]:p-4">
          <thead className="bg-muted">
            <tr>
              <th>Head</th>
              <th>Amount</th>
              <th>Discount</th>
              <th>Net</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-t">
                <td>
                  {item.headName}
                  <span className="ml-2 text-xs text-muted-foreground">
                    {item.headCode}
                  </span>
                </td>
                <td>{money(item.amount)}</td>
                <td>{money(item.discountAmount)}</td>
                <td>{money(item.netAmount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl className="grid gap-4 border-t p-5 sm:grid-cols-5">
          {[
            ["Gross", bill.grossAmount],
            ["Discount", bill.discountAmount],
            ["Net", bill.netAmount],
            ["Paid", bill.paidAmount],
            ["Balance", balance(bill)],
          ].map(([label, amount]) => (
            <div key={String(label)}>
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="mt-1 font-semibold">{money(Number(amount))}</dd>
            </div>
          ))}
        </dl>
      </div>
      <h2 className="mb-3 text-lg font-semibold">Payment history</h2>
      <div className="overflow-x-auto rounded-xl border bg-white">
        <table className="w-full text-sm [&_th]:p-4 [&_th]:text-left [&_td]:p-4">
          <thead className="bg-muted">
            <tr>
              <th>Date</th>
              <th>Receipt</th>
              <th>Allocated amount</th>
              <th>Method</th>
              <th>Received by</th>
            </tr>
          </thead>
          <tbody>
            {allocations.map((row) => (
              <tr key={row.paymentId} className="border-t">
                <td>{feeDate(row.paidAt)}</td>
                <td>
                  <Link
                    className="text-primary hover:underline"
                    href={`/dashboard/fees/payments/${row.paymentId}`}
                  >
                    {row.receiptNo}
                  </Link>
                </td>
                <td>{money(row.amount)}</td>
                <td>{methodLabels[row.method]}</td>
                <td>
                  <PaymentReceiver paymentId={row.paymentId} />
                </td>
              </tr>
            ))}
            {!allocations.length && (
              <tr>
                <td colSpan={5} className="text-center text-muted-foreground">
                  No payments allocated yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <WaiveBillDialog
        bill={waive ? bill : null}
        onClose={() => setWaive(false)}
      />
      {print.open && (
        <PrintOverlay title={`Bill ${bill.billNo}`} onClose={print.close}>
          <BillSheet detail={query.data} school={school.data} rollNo={rollNo} />
        </PrintOverlay>
      )}
    </>
  );
}
export function ReceiptDetailPage({ id }: { id: string }) {
  const query = usePayment(id);
  const school = useFeeSchool();
  const rolls = useFeeRolls();
  const session = useSession();
  const print = usePrintView(`/dashboard/fees/payments/${id}`);
  if (query.isPending || school.isPending || rolls.isPending)
    return (
      <p role="status" className="animate-pulse rounded-xl border bg-white p-8">
        Loading receipt…
      </p>
    );
  if (query.isError || school.isError || rolls.isError)
    return (
      <ErrorState
        error={query.error ?? school.error ?? rolls.error}
        retry={() => {
          void query.refetch();
          void school.refetch();
          void rolls.refetch();
        }}
      />
    );
  const payment = query.data;
  const rollNo =
    rolls.data.find((student) => student.id === payment.student.id)?.rollNo ??
    null;
  const receiver =
    payment.receivedByUserId === session.data?.user.id
      ? (session.data?.user.username ?? "—")
      : (payment.receivedByUserId ?? "—");
  return (
    <>
      <Link
        className="mb-4 inline-block text-sm text-primary hover:underline"
        href="/dashboard/fees/payments"
      >
        ← All payments
      </Link>
      <PageHeader
        eyebrow={`${school.data.name} · ${school.data.code}`}
        title={payment.receiptNo}
        description={`Payment received ${feeDate(payment.paidAt)}`}
        action={<Button onClick={print.show}>Print receipt</Button>}
      />
      <StudentSummary student={payment.student} rollNo={rollNo} />
      <div className="my-6 rounded-xl border bg-white p-6">
        <p className="text-sm text-muted-foreground">
          Amount received · {methodLabels[payment.method]}
        </p>
        <p className="mt-2 text-3xl font-semibold">{money(payment.amount)}</p>
        <p className="mt-2 text-sm">{amountInWords(payment.amount)}</p>
        {payment.note && (
          <p className="mt-4 whitespace-pre-wrap text-sm">
            Note: {payment.note}
          </p>
        )}
        <p className="mt-4 text-sm">Received by: {receiver}</p>
      </div>
      <div className="overflow-x-auto rounded-xl border bg-white">
        <table className="w-full text-sm [&_th]:p-4 [&_th]:text-left [&_td]:p-4">
          <thead className="bg-muted">
            <tr>
              <th>Allocated to bill</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {payment.allocations.map((row) => (
              <tr key={row.billId} className="border-t">
                <td>
                  <Link
                    className="text-primary hover:underline"
                    href={`/dashboard/fees/bills/${row.billId}`}
                  >
                    {row.billNo}
                  </Link>
                </td>
                <td>{money(row.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {print.open && (
        <PrintOverlay
          title={`Receipt ${payment.receiptNo}`}
          onClose={print.close}
        >
          <ReceiptSheet
            payment={payment}
            school={school.data}
            rollNo={rollNo}
            receiver={receiver}
          />
        </PrintOverlay>
      )}
    </>
  );
}
