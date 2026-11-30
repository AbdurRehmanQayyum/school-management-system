import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import { Overview } from "@/components/features/overview/Overview";
import { getDashboardContext, getOverview } from "@/lib/school-data";
import { makeQueryClient, queryKeys } from "@/lib/queries";

export default async function DashboardPage() {
  const { campusId, session } = await getDashboardContext();
  const client = makeQueryClient();
  if (campusId)
    client.setQueryData(
      queryKeys.overview(campusId),
      await getOverview(campusId),
    );
  return (
    <HydrationBoundary state={dehydrate(client)}>
      <Overview username={session.user.username} />
    </HydrationBoundary>
  );
}
