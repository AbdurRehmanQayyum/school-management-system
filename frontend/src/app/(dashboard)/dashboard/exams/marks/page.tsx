import MarksPage from "@/components/features/exams/MarksPage";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ examId?: string }>;
}) {
  const { examId } = await searchParams;
  return <MarksPage initialExamId={typeof examId === "string" ? examId : ""} />;
}
