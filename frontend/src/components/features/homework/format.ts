export {
  financeDate as workDate,
  todayUTC,
} from "@/components/features/finance/format";
export function homeworkBucket(
  dueDate: string,
  today = new Date().toISOString().slice(0, 10),
) {
  return dueDate < today ? "Overdue" : dueDate === today ? "Today" : "Upcoming";
}
