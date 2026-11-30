import { z } from "zod";
export const draftSchema = z.object({
  entries: z
    .array(
      z.object({
        studentId: z.string().min(1),
        status: z.enum(["PRESENT", "ABSENT", "LEAVE", "LATE"]).nullable(),
        note: z.string().max(200, "Use at most 200 characters."),
      }),
    )
    .min(1),
});
export type MarkDraft = z.infer<typeof draftSchema>;
export const lowFiltersSchema = z
  .object({
    classId: z.string(),
    from: z.iso.date("Choose a valid start date."),
    to: z.iso.date("Choose a valid end date."),
    threshold: z
      .number()
      .min(1, "Use a threshold from 1 to 100.")
      .max(100, "Use a threshold from 1 to 100."),
  })
  .refine((value) => value.from <= value.to, {
    path: ["to"],
    message: "End date must be on or after start date.",
  });
export type LowFilterValues = z.infer<typeof lowFiltersSchema>;
