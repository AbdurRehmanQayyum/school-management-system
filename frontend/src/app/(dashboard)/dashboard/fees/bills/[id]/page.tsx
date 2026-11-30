import { Suspense } from "react";
import { BillDetailPage } from "@/components/features/fees/FeeDetails";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Suspense fallback={<p role="status">Loading…</p>}>
      <BillDetailPage id={id} />
    </Suspense>
  );
}
