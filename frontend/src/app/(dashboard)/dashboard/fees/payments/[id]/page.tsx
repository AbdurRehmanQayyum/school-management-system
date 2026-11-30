import { Suspense } from "react";
import { ReceiptDetailPage } from "@/components/features/fees/FeeDetails";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Suspense fallback={<p role="status">Loading…</p>}>
      <ReceiptDetailPage id={id} />
    </Suspense>
  );
}
