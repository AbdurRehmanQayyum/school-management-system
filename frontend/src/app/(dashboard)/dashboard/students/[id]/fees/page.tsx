import { Suspense } from "react";
import { StudentFeePlanPage } from "@/components/features/fees/StudentFeePlanPage";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Suspense fallback={<p role="status">Loading…</p>}>
      <StudentFeePlanPage id={id} />
    </Suspense>
  );
}
