import type { Bill, DiscountType } from "@/types/fees";

export const canManageFees = (role: string | null | undefined) =>
  ["ADMIN", "SUPER_ADMIN", "PRINCIPAL"].includes(role ?? "");
export function cents(value: number): bigint {
  if (!Number.isFinite(value))
    throw new Error("Enter a valid monetary amount.");
  const [integer, fraction = ""] = value.toFixed(2).split(".");
  return BigInt(integer + fraction);
}
export function safeMoney(value: number) {
  return (
    Number.isFinite(value) &&
    value >= 0 &&
    Number.isSafeInteger(Math.round(value * 100)) &&
    Math.abs(value * 100 - Math.round(value * 100)) < 0.00001
  );
}
export function money(value: number) {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })
    .format(value)
    .replace(/^PKR\s*/, "Rs ");
}
export function totalMoney(values: number[]) {
  return Number(values.reduce((sum, value) => sum + cents(value), 0n)) / 100;
}
export function discountNet(amount: number, type: DiscountType, value: number) {
  const gross = cents(amount),
    discount =
      type === "NONE"
        ? 0n
        : type === "FIXED"
          ? cents(value)
          : (gross * cents(value) + 5000n) / 10000n;
  return Number(gross - (discount > gross ? gross : discount)) / 100;
}
export function feeDate(value: string | null | undefined) {
  return value
    ? new Intl.DateTimeFormat("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(value))
    : "—";
}
export function period(year: number, month: number) {
  return new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(
    new Date(
      `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-01T00:00:00Z`,
    ),
  );
}
export function today() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function balance(bill: Bill) {
  return Math.max(
    0,
    Number(cents(bill.netAmount) - cents(bill.paidAmount)) / 100,
  );
}
export function openBills(bills: Bill[]) {
  return bills
    .filter(
      (bill) =>
        ["UNPAID", "PARTIALLY_PAID"].includes(bill.status) && balance(bill) > 0,
    )
    .sort(
      (a, b) =>
        a.dueDate.localeCompare(b.dueDate) ||
        a.createdAt.localeCompare(b.createdAt) ||
        a.billNo.localeCompare(b.billNo),
    );
}
export function autoAllocate(bills: Bill[], amount: number) {
  let remaining = cents(amount);
  return openBills(bills).flatMap((bill) => {
    const due = cents(balance(bill));
    const applied = remaining < due ? remaining : due;
    remaining -= applied;
    return applied > 0n
      ? [{ billId: bill.id, amount: Number(applied) / 100 }]
      : [];
  });
}
const small = [
  "Zero",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];
const tens = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];
function words(value: bigint): string {
  if (value < 20n) return small[Number(value)];
  if (value < 100n)
    return (
      tens[Number(value / 10n)] + (value % 10n ? " " + words(value % 10n) : "")
    );
  for (const [unit, label] of [
    [1000000000000n, "Trillion"],
    [1000000000n, "Billion"],
    [1000000n, "Million"],
    [1000n, "Thousand"],
    [100n, "Hundred"],
  ] as const)
    if (value >= unit)
      return (
        words(value / unit) +
        " " +
        label +
        (value % unit ? " " + words(value % unit) : "")
      );
  return "";
}
export function amountInWords(value: number) {
  const amount = cents(value);
  return `Rupees ${words(amount / 100n)}${amount % 100n ? " and " + words(amount % 100n) + " Paisa" : ""} Only`;
}
