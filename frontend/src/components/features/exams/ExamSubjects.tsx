"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useAttendanceClasses } from "@/components/features/attendance/data";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/shared/DataTable";
import { SelectField } from "@/components/shared/SelectField";
import { ErrorState } from "@/components/shared/ErrorState";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import type { Exam, ExamSubject } from "@/types/exams";
import { useExamSubjects, useExamWrite } from "./data";
import { useCanManageExams, LockedBanner } from "./Shared";
import { SubjectForm } from "./ExamForms";
import { examDate, marksLabel } from "./format";
export function ExamSubjectsPanel({ exam }: { exam: Exam }) {
  const canWrite = useCanManageExams(),
    classes = useAttendanceClasses();
  const [classId, setClassId] = useState(""),
    [edit, setEdit] = useState<ExamSubject>(),
    [remove, setRemove] = useState<ExamSubject>();
  useEffect(() => {
    if (!classId && classes.data?.length) setClassId(classes.data[0].id);
  }, [classId, classes.data]);
  const subjects = useExamSubjects(exam.id, classId),
    write = useExamWrite<{ created: number; reused: number }>();
  const locked = exam.status === "PUBLISHED";
  return (
    <section className="space-y-5" aria-label="Exam subjects">
      {locked && <LockedBanner />}
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-48 flex-1">
          <p className="mb-2 text-sm font-medium">Class</p>
          <SelectField
            label="Class"
            value={classId}
            onChange={setClassId}
            disabled={classes.isPending || write.isPending}
            placeholder="Choose class"
            options={(classes.data ?? []).map((cls) => ({
              value: cls.id,
              label: cls.name,
            }))}
          />
        </div>
        {canWrite && !locked && (
          <Button
            disabled={!classId || write.isPending}
            onClick={async () => {
              try {
                const result = await write.mutateAsync({
                  path: `/${exam.id}/subjects`,
                  method: "POST",
                  body: { classId },
                });
                toast.success(
                  `${result.created} subjects assigned, ${result.reused} reused`,
                );
              } catch {}
            }}
          >
            Assign all subjects
          </Button>
        )}
      </div>
      {classes.error || subjects.error ? (
        <ErrorState
          error={classes.error ?? subjects.error}
          retry={() => {
            void classes.refetch();
            void subjects.refetch();
          }}
        />
      ) : classes.isPending ? (
        <LoadingSkeleton />
      ) : (
        <DataTable
          items={subjects.data?.items ?? []}
          loading={Boolean(classId) && subjects.isPending}
          emptyTitle={
            classes.data?.length
              ? "No subjects assigned"
              : "Create a class first"
          }
          emptyDescription="Assign the class subject set to start entering marks."
          columns={[
            {
              id: "subject",
              header: "Subject",
              cell: (row) => row.subjectName,
            },
            {
              id: "total",
              header: "Total marks",
              cell: (row) => marksLabel(row.totalMarks),
            },
            {
              id: "passing",
              header: "Passing marks",
              cell: (row) => marksLabel(row.passingMarks),
            },
            {
              id: "date",
              header: "Exam date",
              cell: (row) => examDate(row.examDate),
            },
            ...(canWrite && !locked
              ? [
                  {
                    id: "actions",
                    header: "Actions",
                    cell: (row: ExamSubject) => (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setEdit(row)}
                        >
                          Edit subject
                        </Button>
                        {exam.status === "DRAFT" && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setRemove(row)}
                          >
                            Delete subject
                          </Button>
                        )}
                      </div>
                    ),
                  },
                ]
              : []),
          ]}
        />
      )}
      {edit && canWrite && !locked && (
        <SubjectForm subject={edit} onClose={() => setEdit(undefined)} />
      )}
      <ConfirmDialog
        open={Boolean(remove)}
        onOpenChange={(open) => !open && setRemove(undefined)}
        title="Delete exam subject?"
        description={`This removes ${remove?.subjectName ?? "the subject"} and any marks already entered for it.`}
        confirmLabel="Delete subject"
        pending={write.isPending}
        onConfirm={async () => {
          try {
            await write.mutateAsync({
              path: `/${exam.id}/subjects/${remove!.id}`,
              method: "DELETE",
            });
            setRemove(undefined);
            toast.success("Subject removed");
          } catch {}
        }}
      />
    </section>
  );
}
