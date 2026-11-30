import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import { SubjectTable } from "@/components/features/subjects/SubjectTable";
import { getCampusData, getDashboardContext } from "@/lib/school-data";
import { makeQueryClient, queryKeys } from "@/lib/queries";

export default async function SubjectsPage() {
  const { campusId } = await getDashboardContext();
  const client = makeQueryClient();
  if (campusId)
    client.setQueryData(
      queryKeys.classes(campusId),
      (await getCampusData(campusId)).classes,
    );
  return (
    <HydrationBoundary state={dehydrate(client)}>
      <SubjectTable />
    </HydrationBoundary>
  );
}
