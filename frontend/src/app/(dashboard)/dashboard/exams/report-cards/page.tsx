import ReportCardsPage from "@/components/features/exams/ReportCardsPage";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ examId?: string }>;
}) {
  const { examId } = await searchParams;
  return (
    <ReportCardsPage initialExamId={typeof examId === "string" ? examId : ""} />
  );
}
