import { z } from "zod";
import { safeMoney } from "@/lib/fees/money";
import { todayUTC } from "./format";

export const financeYearSchema = z
  .number()
  .int()
  .min(1, "Year must be between 1 and 9999.")
  .max(9999, "Year must be between 1 and 9999.");
export const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid date.")
  .refine(
    (value) =>
      value.slice(0, 4) !== "0000" &&
      !Number.isNaN(Date.parse(value)) &&
      new Date(value).toISOString().slice(0, 10) === value,
    "Choose a valid date.",
  );
const entryDate = dateSchema.refine(
  (value) => value <= todayUTC(),
  "Date cannot be in the future (UTC).",
);
const amount = z
  .number()
  .refine(
    (value) =>
      value > 0 && safeMoney(value) && value === Number(value.toFixed(2)),
    "Amount must be greater than zero with at most two decimal places and within the supported range.",
  );
export const expenseSchema = z.object({
  categoryId: z.string().min(1, "Choose an expense category."),
  expenseDate: entryDate,
  amount,
  description: z.string().max(500),
  paidTo: z.string().max(200),
});
export const incomeSchema = z.object({
  source: z.string().trim().min(1, "Enter an income source.").max(100),
  incomeDate: entryDate,
  amount,
  description: z.string().max(500),
});
export const categorySchema = z.object({
  name: z.string().trim().min(1, "Enter a category name.").max(200),
  isActive: z.boolean(),
});
export const monthRangeSchema = z.object({
  year: financeYearSchema,
  month: z.number().int().min(1).max(12),
});
export const customRangeSchema = z
  .object({ from: dateSchema, to: dateSchema })
  .refine((value) => value.from <= value.to, {
    path: ["to"],
    message: "From date must be on or before to date.",
  });
export const ledgerRangeSchema = z
  .object({
    from: z.union([z.literal(""), dateSchema]),
    to: z.union([z.literal(""), dateSchema]),
  })
  .refine((value) => !value.from || !value.to || value.from <= value.to, {
    path: ["to"],
    message: "From date must be on or before to date.",
  });
