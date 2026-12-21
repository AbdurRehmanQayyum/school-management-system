import { z } from "zod";
export const parentSchema = z.object({
  studentId: z.string().min(1, "Choose a student."),
  username: z
    .string()
    .trim()
    .min(1, "Enter a username.")
    .max(256)
    .regex(/^[a-zA-Z0-9@._+\-]+$/, "Use letters, numbers, or @ . _ + -"),
  displayName: z.string().trim().min(1, "Enter a display name.").max(200),
  initialPassword: z
    .string()
    .max(256)
    .refine(
      (value) => !value || (value.length >= 8 && /\d/.test(value)),
      "Use at least 8 characters including a number, or leave blank to generate.",
    ),
});
