"use client";
import { useState } from "react";
import { ReceiptText } from "lucide-react";
import { StatusBadge } from "@/components/features/fees/FeesShared";
import {
  financeMoney,
  financeDate,
  monthName,
} from "@/components/features/finance/format";
import { balance } from "@/lib/fees/money";
import {
  PortalBack,
  PortalEmpty,
  PortalHeading,
  PortalLink,
  PortalPager,
  PortalState,
} from "./Shared";
import { usePortalBills, usePortalBill } from "./data";

export function PortalBillsPage() {
  const [page, setPage] = useState(1),
    query = usePortalBills(page);
  return (
    <>
      <PortalHeading
        title="Bills"
        description="View your child's fee bills, payments and remaining balances."
      />
      <PortalState query={query}>
        {(data) => (
          <>
            {data.items.length ? (
              <div className="grid gap-4 md:grid-cols-2">
                {data.items.map((bill) => (
                  <PortalLink
                    key={bill.id}
                    href={"/portal/bills/" + bill.id}
                    className="items-start border bg-card p-5"
                  >
                    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <ReceiptText className="mb-3 size-5 text-primary" />
                        <h2 className="font-semibold">{bill.billNo}</h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {bill.frequency === "MONTHLY"
                            ? monthName(bill.month) + " " + bill.year
                            : "One-time bill"}
                        </p>
                      </div>
                      <StatusBadge status={bill.status} />
                    </div>
                    <dl className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <dt className="text-xs text-muted-foreground">
                          Net amount
                        </dt>
                        <dd className="mt-1 font-medium">
                          {financeMoney(bill.netAmount)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">Paid</dt>
                        <dd className="mt-1 font-medium">
                          {financeMoney(bill.paidAmount)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">
                          Balance
                        </dt>
                        <dd
                          className={
                            balance(bill) > 0
                              ? "mt-1 font-semibold text-destructive"
                              : "mt-1 font-semibold"
                          }
                        >
                          {financeMoney(balance(bill))}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">
                          Due date
                        </dt>
                        <dd className="mt-1">{financeDate(bill.dueDate)}</dd>
                      </div>
                    </dl>
                  </PortalLink>
                ))}
              </div>
            ) : (
              <PortalEmpty
                title="No bills yet"
                description="Your child's fee bills will appear here when issued."
              />
            )}
            <PortalPager
              page={page}
              total={data.total}
              pageSize={10}
              onChange={setPage}
            />
          </>
        )}
      </PortalState>
    </>
  );
}
export function PortalBillDetail({ id }: { id: string }) {
  const query = usePortalBill(id);
  return (
    <>
      <PortalBack href="/portal/bills" label="All bills" />
      <PortalHeading
        title="Bill details"
        description="A read-only record of charges and payments."
      />
      <PortalState query={query}>
        {({ bill, items, allocations }) => (
          <div className="space-y-5">
            <section className="rounded-2xl border bg-card p-5">
              <div className="flex flex-wrap justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold">{bill.billNo}</h2>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {bill.student.name} · {bill.student.className} /{" "}
                    {bill.student.sectionName}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Due {financeDate(bill.dueDate)}
                  </p>
                </div>
                <StatusBadge status={bill.status} />
              </div>
            </section>
            <section className="overflow-hidden rounded-2xl border bg-card">
              <h2 className="p-5 font-semibold">Bill items</h2>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[28rem] text-left text-sm">
                  <thead className="bg-muted/60">
                    <tr>
                      {["Fee head", "Amount", "Discount", "Net"].map(
                        (label) => (
                          <th key={label} className="p-4 font-medium">
                            {label}
                          </th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item.id} className="border-t">
                        <td className="p-4">{item.headName}</td>
                        <td className="p-4 whitespace-nowrap">
                          {financeMoney(item.amount)}
                        </td>
                        <td className="p-4 whitespace-nowrap">
                          {financeMoney(item.discountAmount)}
                        </td>
                        <td className="p-4 whitespace-nowrap">
                          {financeMoney(item.netAmount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <dl className="grid grid-cols-2 gap-4 border-t p-5 sm:grid-cols-4">
                {[
                  ["Gross", bill.grossAmount],
                  ["Discount", bill.discountAmount],
                  ["Net", bill.netAmount],
                  ["Paid", bill.paidAmount],
                  ["Balance", balance(bill)],
                ].map(([label, amount]) => (
                  <div key={label}>
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd
                      className={
                        "mt-1 font-semibold " +
                        (label === "Balance" && Number(amount) > 0
                          ? "text-destructive"
                          : "")
                      }
                    >
                      {financeMoney(Number(amount))}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
            <section>
              <h2 className="mb-4 text-lg font-semibold">Payment history</h2>
              {allocations.length ? (
                <div className="grid gap-3">
                  {allocations.map((payment) => (
                    <div
                      key={payment.paymentId}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-5"
                    >
                      <div>
                        <h3 className="font-medium">{payment.receiptNo}</h3>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {financeDate(payment.paidAt)} ·{" "}
                          {payment.method.toLowerCase()}
                        </p>
                      </div>
                      <strong>{financeMoney(payment.amount)}</strong>
                    </div>
                  ))}
                </div>
              ) : (
                <PortalEmpty
                  title="No payments recorded"
                  description="Payments allocated to this bill will appear here."
                />
              )}
            </section>
          </div>
        )}
      </PortalState>
    </>
  );
}
