import { PortalReportCardDetail } from "@/components/features/portal/ReportCardsPage";
export default async function CardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <PortalReportCardDetail id={(await params).id} />;
}
