import { z } from "zod";

export const dateOnly = z.iso.date({ error: "Enter a valid date." });
export const homeworkSchema = z
  .object({
    classId: z.string().min(1, "Choose a class."),
    sectionId: z.string().min(1, "Choose a section."),
    subjectId: z.string().min(1, "Choose a subject."),
    title: z.string().trim().min(1, "Enter a title.").max(200),
    description: z.string().trim().min(1, "Enter a description.").max(2000),
    assignedDate: dateOnly,
    dueDate: dateOnly,
  })
  .refine((value) => value.dueDate >= value.assignedDate, {
    path: ["dueDate"],
    message: "Due date must be on or after assigned date.",
  });
export const homeworkRangeSchema = z
  .object({
    from: z.union([dateOnly, z.literal("")]),
    to: z.union([dateOnly, z.literal("")]),
  })
  .refine((value) => !value.from || !value.to || value.from <= value.to, {
    path: ["to"],
    message: "To date must be on or after from date.",
  });
