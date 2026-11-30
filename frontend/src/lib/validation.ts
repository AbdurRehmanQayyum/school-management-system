import { z } from "zod";

const name = z.string().trim().min(1, "This field is required.").max(200);
const optionalText = (max: number) => z.string().trim().max(max);
const password = z
  .string()
  .min(8, "Use at least 8 characters.")
  .refine(
    (value) => new TextEncoder().encode(value).length <= 72,
    "Use at most 72 UTF-8 bytes.",
  );
export const loginSchema = z.object({
  schoolCode: z.string().trim().min(1, "Enter your school code.").max(32),
  username: z.string().trim().min(1, "Enter your username.").max(64),
  password: z
    .string()
    .min(1, "Enter your password.")
    .refine(
      (value) => new TextEncoder().encode(value).length <= 72,
      "Use at most 72 UTF-8 bytes.",
    ),
});
export const signupSchema = z.object({
  school: z.object({
    name,
    code: z
      .string()
      .trim()
      .min(1, "Enter a school code.")
      .max(32)
      .regex(
        /^[A-Za-z0-9_-]+$/,
        "Use letters, numbers, hyphens or underscores.",
      ),
    ownerName: name,
    phone: optionalText(40),
    address: optionalText(1000),
  }),
  campusName: name,
  principal: z.object({
    name,
    username: z.string().trim().min(1).max(64),
    password,
  }),
  session: z
    .object({
      name: z.string().trim().min(1).max(80),
      startDate: z.iso.date(),
      endDate: z.iso.date(),
    })
    .refine((value) => value.endDate > value.startDate, {
      path: ["endDate"],
      message: "End date must follow start date.",
    }),
});
export const classSchema = z.object({
  name,
  level: z.number().int().min(0).max(14),
});
export const sectionSchema = z.object({ name });
export const subjectSchema = z.object({ name });
export const campusSchema = z.object({
  name,
  phone: optionalText(40),
  address: optionalText(1000),
});
export const studentSchema = z.object({
  admissionNo: z.string().trim().min(1, "Enter an admission number.").max(100),
  rollNo: z
    .string()
    .refine(
      (value) =>
        !value ||
        (/^\d+$/.test(value) &&
          Number(value) > 0 &&
          Number(value) <= 2147483647),
      "Use a positive whole number.",
    ),
  name,
  fatherName: name,
  dateOfBirth: z
    .union([z.literal(""), z.iso.date()])
    .refine(
      (value) => !value || value <= new Date().toISOString().slice(0, 10),
      "Date of birth cannot be in the future.",
    ),
  gender: z.enum(["", "M", "F"]),
  cnicBForm: optionalText(30),
  mobile: optionalText(40),
  address: optionalText(1000),
  classId: z.string().min(1, "Choose a class."),
  sectionId: z.string().min(1, "Choose a section."),
  monthlyDiscount: z.number().int().min(0).max(2147483647),
  photoUrl: z.string().max(2000),
});
export const settingsSchema = z.object({
  name,
  phone: optionalText(40),
  address: optionalText(1000),
  feeDueDay: z.number().int().min(1).max(31),
  lateFine: z.number().int().min(0).max(2147483647),
  passingPercentage: z.number().int().min(0).max(100),
  bankName: optionalText(200),
  accountTitle: optionalText(200),
  accountNumber: optionalText(200),
});
export type LoginValues = z.infer<typeof loginSchema>;
export type SignupValues = z.infer<typeof signupSchema>;
export type ClassValues = z.infer<typeof classSchema>;
export type SectionValues = z.infer<typeof sectionSchema>;
export type SubjectValues = z.infer<typeof subjectSchema>;
export type StudentValues = z.infer<typeof studentSchema>;
export type SettingsValues = z.infer<typeof settingsSchema>;
