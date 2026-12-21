import { PortalBillDetail } from "@/components/features/portal/BillsPage";
export default async function BillPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <PortalBillDetail id={(await params).id} />;
}
