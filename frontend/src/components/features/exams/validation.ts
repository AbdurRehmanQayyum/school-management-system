import { z } from "zod";
import type { GradeScale, MarkEntry } from "@/types/exams";
const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid date.")
  .refine(
    (value) =>
      value.slice(0, 4) !== "0000" &&
      !Number.isNaN(Date.parse(value)) &&
      new Date(value).toISOString().slice(0, 10) === value,
    "Choose a valid date.",
  );
export const examSchema = z
  .object({
    typeId: z.string().min(1, "Choose an exam type."),
    title: z.string().trim().min(1, "Enter an exam title.").max(200),
    startDate: date,
    endDate: z.union([z.literal(""), date]),
  })
  .refine((value) => !value.endDate || value.endDate >= value.startDate, {
    path: ["endDate"],
    message: "End date must be on or after the start date.",
  });
export const subjectSchema = z
  .object({
    totalMarks: z.number().int().positive().max(2147483647),
    passingMarks: z.number().int().positive().max(2147483647),
    examDate: z.union([z.literal(""), date]),
  })
  .refine((value) => value.passingMarks <= value.totalMarks, {
    path: ["passingMarks"],
    message: "Passing marks cannot exceed total marks.",
  });
export const typeSchema = z.object({
  name: z.string().trim().min(1, "Enter a type name.").max(200),
  isActive: z.boolean(),
});
const twoDecimals = (value: number) =>
  Math.abs(value * 100 - Math.round(value * 100)) < 0.000001;
export const gradeSchema = z
  .object({
    gradeName: z.string().trim().min(1).max(50),
    minPercent: z
      .number()
      .min(0)
      .max(100)
      .refine(twoDecimals, "Use at most two decimal places."),
    maxPercent: z
      .number()
      .min(0)
      .max(100)
      .refine(twoDecimals, "Use at most two decimal places."),
    sortOrder: z.number().int().min(-2147483648).max(2147483647),
    remarks: z.string().max(1000),
  })
  .refine((value) => value.minPercent <= value.maxPercent, {
    path: ["maxPercent"],
    message: "Maximum must be at least the minimum.",
  });
export function overlappingGrade(
  min: number,
  max: number,
  grades: GradeScale[],
  id?: string,
) {
  return grades.find(
    (grade) =>
      grade.id !== id && min <= grade.maxPercent && max >= grade.minPercent,
  );
}
export interface MarkDraft {
  studentId: string;
  marks: string;
  isAbsent: boolean;
  remarks: string;
}
export function markIssue(row: MarkDraft, total: number) {
  if (row.remarks.length > 200) return "Remarks cannot exceed 200 characters.";
  if (row.marks === "")
    return row.isAbsent ? "An absent student must have 0 marks." : undefined;
  const value = Number(row.marks);
  if (!Number.isFinite(value) || value < 0 || value > total)
    return `Marks must be between 0 and ${marksLimit(total)}.`;
  if (value > 999.99 || !twoDecimals(value))
    return "Use at most two decimal places, up to 999.99.";
  if (row.isAbsent && value !== 0)
    return "An absent student must have 0 marks.";
}
const marksLimit = (total: number) => total.toFixed(2);
export function markPayload(rows: MarkDraft[]): MarkEntry[] {
  return rows
    .filter((row) => row.marks !== "")
    .map((row) => ({
      studentId: row.studentId,
      marks: Number(row.marks),
      isAbsent: row.isAbsent,
      remarks: row.remarks || null,
    }));
}
