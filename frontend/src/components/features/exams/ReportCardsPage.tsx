"use client";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable } from "@/components/shared/DataTable";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { browserApi } from "@/lib/api-browser";
import { errorMessage } from "@/lib/api-error";
import { useAttendanceSchool } from "@/components/features/attendance/data";
import type { ReportCard, ReportRow } from "@/types/exams";
import {
  useExamScope,
  ExamSelectors,
  FilterBox,
  ScopeError,
  GradeChip,
  ExamDialog,
} from "./Shared";
import { examAllPages, useReportCard, useReportCards } from "./data";
import { marksLabel, ordinal, percentLabel } from "./format";
import { ReportCardSheet } from "./ReportCard";
import { ReportPrint } from "./ReportPrint";
export default function ReportCardsPage({
  initialExamId = "",
}: {
  initialExamId?: string;
}) {
  const scope = useExamScope(initialExamId),
    school = useAttendanceSchool();
  const [page, setPage] = useState(1),
    [studentId, setStudentId] = useState(""),
    [printCards, setPrintCards] = useState<ReportCard[]>([]),
    [confirmAll, setConfirmAll] = useState(false),
    [busy, setBusy] = useState(false);
  const published = scope.exam.data?.status === "PUBLISHED";
  const cards = useReportCards(scope.examId, scope.classId, page, published),
    detail = useReportCard(scope.examId, studentId);
  async function preparePrint(id?: string) {
    setBusy(true);
    try {
      const students = id
        ? [id]
        : (
            await examAllPages<ReportRow>(
              `/exams/${scope.examId}/report-cards`,
              { classId: scope.classId },
            )
          ).map((row) => row.student.studentId);
      const results: ReportCard[] = [];
      // Fetch in small batches. Preview one student at a time through the existing overlay.
      for (let offset = 0; offset < students.length; offset += 4)
        results.push(
          ...(await Promise.all(
            students
              .slice(offset, offset + 4)
              .map((student) =>
                browserApi<ReportCard>(
                  `/exams/${scope.examId}/report-cards/${student}`,
                ),
              ),
          )),
        );
      setConfirmAll(false);
      setStudentId("");
      setPrintCards(results);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageHeader
        eyebrow="Examinations"
        title="Report Cards"
        description="Published results with class positions, grades and individual A4 report cards."
        action={
          <Button
            variant="outline"
            disabled={!published || !cards.data?.total || !school.data || busy}
            onClick={() => setConfirmAll(true)}
            loading={busy}
          >
            Print all
          </Button>
        }
      />
      <FilterBox>
        <ExamSelectors
          scope={scope}
          disabled={busy}
          onChange={() => {
            setPage(1);
            setStudentId("");
            setConfirmAll(false);
          }}
        />
      </FilterBox>
      <ScopeError scope={scope} />
      {busy && (
        <p role="status" className="mutation-progress mb-5">
          Preparing report cards…
        </p>
      )}
      {!scope.error &&
        (scope.exams.isPending ||
        scope.classes.isPending ||
        (Boolean(scope.examId) && scope.exam.isPending) ? (
          <LoadingSkeleton />
        ) : !scope.examId ? (
          <EmptyState
            title="No exams available"
            description="Create and publish an exam to view report cards."
          />
        ) : !published ? (
          <EmptyState
            title="Report cards are not published yet"
            description="Start the exam, complete marks entry, then publish it from Exams."
          />
        ) : cards.error ? (
          <ErrorState error={cards.error} retry={() => void cards.refetch()} />
        ) : (
          <DataTable
            items={(cards.data?.items ?? []).map((row) => ({
              ...row,
              id: row.student.studentId,
            }))}
            loading={Boolean(scope.classId) && cards.isPending}
            emptyTitle="No report cards in this class"
            emptyDescription="This exam needs assigned subjects and a class roster."
            pagination={{
              page,
              pageSize: 20,
              total: cards.data?.total ?? 0,
              onChange: setPage,
            }}
            columns={[
              {
                id: "rank",
                header: "Position",
                cell: (row) => (
                  <strong className="text-primary">
                    {ordinal(row.position)}
                  </strong>
                ),
              },
              {
                id: "student",
                header: "Student",
                cell: (row) => (
                  <button
                    className="text-left font-medium hover:underline"
                    onClick={() => setStudentId(row.student.studentId)}
                  >
                    {row.student.name}
                    <span className="mt-1 block text-xs font-normal text-muted-foreground">
                      Roll {row.student.rollNo ?? "—"} ·{" "}
                      {row.student.sectionName}
                    </span>
                  </button>
                ),
              },
              {
                id: "obtained",
                header: "Marks obtained",
                cell: (row) => marksLabel(row.obtained),
              },
              {
                id: "total",
                header: "Total",
                cell: (row) => marksLabel(row.possible),
              },
              {
                id: "percent",
                header: "%",
                cell: (row) => percentLabel(row.percentage),
              },
              {
                id: "grade",
                header: "Grade",
                cell: (row) => <GradeChip grade={row.grade} />,
              },
              {
                id: "absent",
                header: "Absent subjects",
                cell: (row) => row.absentCount,
              },
              {
                id: "actions",
                header: "Actions",
                cell: (row) => (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setStudentId(row.student.studentId)}
                    >
                      View
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy || !school.data}
                      onClick={() => void preparePrint(row.student.studentId)}
                      loading={busy}
                    >
                      Print
                    </Button>
                  </div>
                ),
              },
            ]}
          />
        ))}
      {school.error && (
        <div className="mt-4">
          <ErrorState
            error={school.error}
            retry={() => void school.refetch()}
          />
        </div>
      )}
      {studentId && (
        <ExamDialog
          title="Student report card"
          description="Computed from the published exam. Absent subjects are excluded from totals."
          onClose={() => setStudentId("")}
        >
          {detail.error || school.error ? (
            <ErrorState
              error={detail.error ?? school.error}
              retry={() => {
                void detail.refetch();
                void school.refetch();
              }}
            />
          ) : detail.data && school.data ? (
            <>
              <ReportCardSheet card={detail.data} school={school.data} />
              <Button
                disabled={busy}
                onClick={() => {
                  setPrintCards([detail.data!]);
                  setStudentId("");
                }}
                loading={busy}
              >
                Print report card
              </Button>
            </>
          ) : (
            <LoadingSkeleton />
          )}
        </ExamDialog>
      )}
      <ConfirmDialog
        open={confirmAll}
        onOpenChange={setConfirmAll}
        title="Print all report cards?"
        description={`This will print ${cards.data?.total ?? 0} pages, one page per student. The preview shows each student in turn; print and continue to the next student.`}
        confirmLabel={`Prepare ${cards.data?.total ?? 0} pages`}
        destructive={false}
        pending={busy}
        onConfirm={() => void preparePrint()}
      />
      {printCards.length > 0 && school.data && (
        <ReportPrint
          cards={printCards}
          school={school.data}
          onClose={() => setPrintCards([])}
        />
      )}
    </>
  );
}
