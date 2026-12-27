"use client";
import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable } from "@/components/shared/DataTable";
import { SelectField } from "@/components/shared/SelectField";
import { ErrorState } from "@/components/shared/ErrorState";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Button } from "@/components/ui/button";
import type { Exam } from "@/types/exams";
import { useExams, useExamTypes, useExamWrite } from "./data";
import {
  useCanManageExams,
  ExamDialog,
  ExamStatusChip,
  FilterBox,
} from "./Shared";
import { examDate } from "./format";
import { ExamForm } from "./ExamForms";
import { ExamTypes } from "./ExamTypes";
import { ExamSubjectsPanel } from "./ExamSubjects";
export default function ExamsPage() {
  const canWrite = useCanManageExams();
  const [status, setStatus] = useState("ALL"),
    [typeId, setTypeId] = useState("ALL"),
    [page, setPage] = useState(1);
  const [form, setForm] = useState<Exam | "new">(),
    [typesOpen, setTypesOpen] = useState(false),
    [selected, setSelected] = useState<Exam>(),
    [publish, setPublish] = useState<Exam>(),
    [remove, setRemove] = useState<Exam>();
  const query = useExams({
      status: status === "ALL" ? undefined : status,
      typeId: typeId === "ALL" ? undefined : typeId,
      page,
      pageSize: 20,
    }),
    types = useExamTypes(),
    write = useExamWrite();
  // Resolve the current query row so a completed status mutation updates open details.
  const detail =
    query.data?.items.find((row) => row.id === selected?.id) ?? selected;
  return (
    <>
      <PageHeader
        eyebrow="Examinations"
        title="Exams"
        description="Plan assessments, record marks and publish results for your school."
        action={
          canWrite && (
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setTypesOpen(true)}>
                Types
              </Button>
              <Button onClick={() => setForm("new")}>Create exam</Button>
            </div>
          )
        }
      />
      <FilterBox>
        <div>
          <p className="mb-2 text-sm font-medium">Status</p>
          <SelectField
            label="Status"
            value={status}
            onChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
            options={[
              { value: "ALL", label: "All statuses" },
              ...["DRAFT", "ONGOING", "PUBLISHED"].map((value) => ({
                value,
                label: value,
              })),
            ]}
          />
        </div>
        <div>
          <p className="mb-2 text-sm font-medium">Type</p>
          <SelectField
            label="Type"
            value={typeId}
            onChange={(value) => {
              setTypeId(value);
              setPage(1);
            }}
            disabled={types.isPending}
            options={[
              { value: "ALL", label: "All types" },
              ...(types.data ?? []).map((type) => ({
                value: type.id,
                label: type.name,
              })),
            ]}
          />
        </div>
      </FilterBox>
      {query.error || types.error ? (
        <ErrorState
          error={query.error ?? types.error}
          retry={() => {
            void query.refetch();
            void types.refetch();
          }}
        />
      ) : (
        <DataTable
          items={query.data?.items ?? []}
          loading={query.isPending}
          emptyTitle="No exams yet"
          emptyDescription="Create an exam to assign subjects and begin recording marks."
          pagination={{
            page,
            pageSize: 20,
            total: query.data?.total ?? 0,
            onChange: setPage,
          }}
          columns={[
            {
              id: "title",
              header: "Title",
              cell: (exam) => (
                <button
                  className="text-left font-medium text-primary hover:underline"
                  onClick={() => setSelected(exam)}
                >
                  {exam.title}
                </button>
              ),
            },
            { id: "type", header: "Type", cell: (exam) => exam.examTypeName },
            {
              id: "dates",
              header: "Dates",
              cell: (exam) => (
                <span className="whitespace-nowrap">
                  {examDate(exam.startDate)}
                  {exam.endDate && ` – ${examDate(exam.endDate)}`}
                </span>
              ),
            },
            {
              id: "status",
              header: "Status",
              cell: (exam) => <ExamStatusChip status={exam.status} />,
            },
            {
              id: "actions",
              header: "Actions",
              cell: (exam) => (
                <div className="flex min-w-64 flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setSelected(exam)}
                  >
                    View / Manage Subjects
                  </Button>
                  <Button size="sm" variant="outline" asChild>
                    <Link href={`/dashboard/exams/marks?examId=${exam.id}`}>
                      Marks
                    </Link>
                  </Button>
                  <Button size="sm" variant="outline" asChild>
                    <Link
                      href={`/dashboard/exams/report-cards?examId=${exam.id}`}
                    >
                      Report Cards
                    </Link>
                  </Button>
                  {canWrite && exam.status !== "PUBLISHED" && (
                    <>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setForm(exam)}
                      >
                        Edit exam
                      </Button>
                      <Button
                        size="sm"
                        disabled={write.isPending}
                        onClick={async () => {
                          if (exam.status === "ONGOING") {
                            setPublish(exam);
                            return;
                          }
                          try {
                            await write.mutateAsync({
                              path: `/${exam.id}/status`,
                              method: "POST",
                              body: { status: "ONGOING" },
                            });
                            toast.success("Exam started");
                          } catch {}
                        }}
                        loading={write.isPending}
                      >
                        {exam.status === "DRAFT" ? "Start" : "Publish"}
                      </Button>
                      {exam.status === "DRAFT" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setRemove(exam)}
                        >
                          Delete exam
                        </Button>
                      )}
                    </>
                  )}
                </div>
              ),
            },
          ]}
        />
      )}
      {form && canWrite && (
        <ExamForm
          exam={form === "new" ? undefined : form}
          onClose={() => setForm(undefined)}
        />
      )}
      {typesOpen && canWrite && (
        <ExamTypes onClose={() => setTypesOpen(false)} />
      )}
      {detail && (
        <ExamDialog
          title={detail.title}
          description={`${detail.examTypeName} · ${examDate(detail.startDate)}${detail.endDate ? ` – ${examDate(detail.endDate)}` : ""}`}
          onClose={() => setSelected(undefined)}
        >
          <ExamStatusChip status={detail.status} />
          <ExamSubjectsPanel exam={detail} />
        </ExamDialog>
      )}
      <ConfirmDialog
        open={Boolean(publish)}
        onOpenChange={(open) => !open && setPublish(undefined)}
        title="Publish exam?"
        description="Publishing locks all marks entry. This cannot be undone."
        confirmLabel="Publish exam"
        pending={write.isPending}
        onConfirm={async () => {
          try {
            await write.mutateAsync({
              path: `/${publish!.id}/status`,
              method: "POST",
              body: { status: "PUBLISHED" },
            });
            setPublish(undefined);
            toast.success("Exam published");
          } catch {}
        }}
      />
      <ConfirmDialog
        open={Boolean(remove)}
        onOpenChange={(open) => !open && setRemove(undefined)}
        title="Delete exam?"
        description={`Delete ${remove?.title ?? "this exam"}? Only a draft without marks can be deleted.`}
        confirmLabel="Delete exam"
        pending={write.isPending}
        onConfirm={async () => {
          try {
            await write.mutateAsync({
              path: `/${remove!.id}`,
              method: "DELETE",
            });
            setRemove(undefined);
            setPage(1);
            toast.success("Exam deleted");
          } catch {}
        }}
      />
    </>
  );
}
