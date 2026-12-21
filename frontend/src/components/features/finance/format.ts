import { money, totalMoney } from "@/lib/fees/money";

// Retain W2's currency formatter and grouping, adding the requested two decimals
// locally so existing Fee displays keep their formatting.
export function financeMoney(value: number) {
  const label = money(Math.abs(value))
    .replace(/\s+/g, " ")
    .replace(/^Rs\.?\s*/, "Rs ");
  const [whole, fraction = ""] = label.split(".");
  return `${value < 0 ? "−" : ""}${whole}.${fraction.padEnd(2, "0")}`;
}
export const financeDate = (value: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value.slice(0, 10)}T00:00:00Z`));
export const todayUTC = () => new Date().toISOString().slice(0, 10);
export const currentPeriod = () => {
  const date = new Date();
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 };
};
export const monthName = (month: number) =>
  new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(2024, month - 1, 1)),
  );
export const monthOptions = Array.from({ length: 12 }, (_, index) => ({
  value: String(index + 1),
  label: monthName(index + 1),
}));
export const totalIncome = (row: {
  feeCollection: number;
  otherIncome: number;
}) => totalMoney([row.feeCollection, row.otherIncome]);
