import { StudentAttendancePage } from "@/components/features/attendance/AttendanceSummary";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <StudentAttendancePage id={id} />;
}
