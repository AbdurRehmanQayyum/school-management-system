import { z } from "zod";
export const announcementSchema = z.object({
  title: z.string().trim().min(1, "Enter a title.").max(200),
  body: z.string().trim().min(1, "Enter the announcement.").max(4000),
  classId: z.string(),
});
