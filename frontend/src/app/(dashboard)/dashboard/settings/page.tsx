import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import { SchoolSettingsForm } from "@/components/features/settings/SchoolSettingsForm";
import { getDashboardContext } from "@/lib/school-data";
import { makeQueryClient, queryKeys } from "@/lib/queries";

export default async function SettingsPage() {
  const { settings } = await getDashboardContext();
  const client = makeQueryClient();
  client.setQueryData(queryKeys.settings, settings);
  return (
    <HydrationBoundary state={dehydrate(client)}>
      <SchoolSettingsForm />
    </HydrationBoundary>
  );
}
