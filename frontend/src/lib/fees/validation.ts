import { z } from "zod";
import type { Bill } from "@/types/fees";
import { balance, cents, safeMoney, totalMoney } from "./money";

const amount = z
  .number()
  .refine(
    safeMoney,
    "Use a nonnegative amount with at most 2 decimals, within the browser's safe range.",
  );
export const feeHeadSchema = z.object({
  name: z.string().trim().min(1, "Enter a fee head name.").max(200),
  code: z
    .string()
    .trim()
    .min(1, "Enter a code.")
    .max(50)
    .regex(/^[A-Za-z0-9_-]+$/, "Use letters, digits, hyphens or underscores."),
  classId: z.string(),
  amount,
  frequency: z.enum(["ONE_TIME", "MONTHLY"]),
  isActive: z.boolean(),
});
export const feePlanSchema = z
  .object({
    items: z
      .array(
        z.object({
          feeHeadId: z.string().min(1),
          discountType: z.enum(["NONE", "PERCENT", "FIXED"]),
          discountValue: amount,
          discountReason: z.string().max(1000),
        }),
      )
      .max(200),
  })
  .superRefine((value, context) => {
    if (
      new Set(value.items.map((item) => item.feeHeadId)).size !==
      value.items.length
    )
      context.addIssue({
        code: "custom",
        path: ["items"],
        message: "Assign each head only once.",
      });
    value.items.forEach((item, i) => {
      if (item.discountType === "NONE" && item.discountValue !== 0)
        context.addIssue({
          code: "custom",
          path: ["items", i, "discountValue"],
          message: "No discount requires a zero value.",
        });
    });
  });
export const generationSchema = z
  .object({
    mode: z.enum(["MONTHLY", "ONE_TIME"]),
    year: z.number().int().min(1).max(9999),
    month: z.number().int().min(1).max(12),
    classId: z.string(),
    studentId: z.string(),
    dueDate: z.union([z.literal(""), z.iso.date()]),
  })
  .superRefine((value, context) => {
    if (value.mode === "ONE_TIME" && !value.studentId)
      context.addIssue({
        code: "custom",
        path: ["studentId"],
        message: "Choose a student.",
      });
  });
export function paymentSchema(bills: Bill[]) {
  return z
    .object({
      studentId: z.string().min(1, "Choose a student."),
      amount: amount.refine(
        (value) => value > 0,
        "Enter an amount greater than zero.",
      ),
      method: z.enum(["CASH", "BANK", "CHEQUE", "ONLINE"]),
      note: z.string().max(2000),
      manual: z.boolean(),
      allocations: z.array(z.object({ billId: z.string(), amount })),
    })
    .superRefine((value, context) => {
      if (!safeMoney(value.amount)) return;
      const outstanding = totalMoney(bills.map(balance));
      if (cents(value.amount) > cents(outstanding))
        context.addIssue({
          code: "custom",
          path: ["amount"],
          message: "Payment exceeds the student's outstanding balance.",
        });
      if (value.manual) {
        if (value.allocations.some((item) => !safeMoney(item.amount))) return;
        if (
          new Set(value.allocations.map((item) => item.billId)).size !==
          value.allocations.length
        )
          context.addIssue({
            code: "custom",
            path: ["allocations"],
            message: "Each bill can only be allocated once.",
          });
        value.allocations.forEach((item, index) => {
          const bill = bills.find((bill) => bill.id === item.billId);
          if (!bill || cents(item.amount) > cents(balance(bill)))
            context.addIssue({
              code: "custom",
              path: ["allocations", index, "amount"],
              message: "Allocation exceeds the bill's remaining balance.",
            });
        });
        if (
          cents(totalMoney(value.allocations.map((item) => item.amount))) !==
          cents(value.amount)
        )
          context.addIssue({
            code: "custom",
            path: ["allocations"],
            message: "Allocation total must equal the payment amount.",
          });
      }
    });
}
export type FeeHeadValues = z.infer<typeof feeHeadSchema>;
export type FeePlanValues = z.infer<typeof feePlanSchema>;
export type GenerationValues = z.infer<typeof generationSchema>;
export type PaymentValues = z.infer<ReturnType<typeof paymentSchema>>;
