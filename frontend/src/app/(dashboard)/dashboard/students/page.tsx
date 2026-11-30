import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import { StudentTable } from "@/components/features/students/StudentTable";
import {
  getCampusData,
  getDashboardContext,
  getStudents,
} from "@/lib/school-data";
import { makeQueryClient, queryKeys } from "@/lib/queries";

export default async function StudentsPage() {
  const { campusId } = await getDashboardContext();
  const client = makeQueryClient();
  if (campusId) {
    const filters = {
      campusId,
      status: "ACTIVE" as const,
      page: 1,
      pageSize: 20,
    };
    const [data, students] = await Promise.all([
      getCampusData(campusId),
      getStudents(filters),
    ]);
    client.setQueryData(queryKeys.classes(campusId), data.classes);
    client.setQueryData(queryKeys.students(filters), students);
  }
  return (
    <HydrationBoundary state={dehydrate(client)}>
      <StudentTable />
    </HydrationBoundary>
  );
}
