import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import { ClassTable } from "@/components/features/classes/ClassTable";
import { getCampusData, getDashboardContext } from "@/lib/school-data";
import { makeQueryClient, queryKeys } from "@/lib/queries";

export default async function ClassesPage() {
  const { campusId } = await getDashboardContext();
  const client = makeQueryClient();
  if (campusId)
    client.setQueryData(
      queryKeys.classes(campusId),
      (await getCampusData(campusId)).classes,
    );
  return (
    <HydrationBoundary state={dehydrate(client)}>
      <ClassTable />
    </HydrationBoundary>
  );
}
