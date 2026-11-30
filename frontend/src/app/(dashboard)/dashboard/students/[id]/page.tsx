import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import { notFound } from "next/navigation";
import { StudentProfile } from "@/components/features/students/StudentProfile";
import { getStudent } from "@/lib/school-data";
import { makeQueryClient, queryKeys } from "@/lib/queries";
import { ApiError } from "@/lib/api-error";

export default async function StudentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(id)) notFound();
  const client = makeQueryClient();
  try {
    client.setQueryData(queryKeys.student(id), await getStudent(id));
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
  return (
    <HydrationBoundary state={dehydrate(client)}>
      <StudentProfile id={id} />
    </HydrationBoundary>
  );
}
