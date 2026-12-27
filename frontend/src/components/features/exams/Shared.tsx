"use client";
import { useEffect, useState, type ReactNode } from "react";
import { useSession } from "next-auth/react";
import { LockKeyhole } from "lucide-react";
import { canMarkAttendance } from "@/components/features/attendance/roles";
import { useAttendanceClasses } from "@/components/features/attendance/data";
import { StatusBadge as SharedStatusBadge } from "@/components/shared/StatusBadge";
import { SelectField } from "@/components/shared/SelectField";
import { ErrorState } from "@/components/shared/ErrorState";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useExam, useExamOptions } from "./data";
import type { ExamStatus } from "@/types/exams";
import "./exams.css";
export const useCanManageExams = () =>
  canMarkAttendance(useSession().data?.user.role);
export function GradeChip({ grade }: { grade: string }) {
  return <SharedStatusBadge status={grade}>{grade}</SharedStatusBadge>;
}
export function ExamStatusChip({ status }: { status: ExamStatus }) {
  return <SharedStatusBadge status={status}>{status}</SharedStatusBadge>;
}
export function LockedBanner() {
  return (
    <div
      role="status"
      className="mb-5 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900"
    >
      <LockKeyhole className="size-5 shrink-0" />
      Exam published — academic data locked
    </div>
  );
}
export function ExamDialog({
  title,
  description,
  children,
  onClose,
}: {
  title: string;
  description: string;
  children: ReactNode;
  onClose: () => void;
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
export function FilterBox({ children }: { children: ReactNode }) {
  return (
    <details open className="mb-6 rounded-xl border bg-card p-4">
      <summary className="mb-3 min-h-11 cursor-pointer text-sm font-medium md:hidden">
        Filters
      </summary>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
    </details>
  );
}
export function useExamScope(initialExamId = "") {
  const exams = useExamOptions(),
    classes = useAttendanceClasses();
  const [examId, setExamId] = useState(initialExamId),
    [classId, setClassId] = useState("");
  useEffect(() => {
    if (!examId && exams.data?.length) setExamId(exams.data[0].id);
  }, [examId, exams.data]);
  useEffect(() => {
    if (!classId && classes.data?.length) setClassId(classes.data[0].id);
  }, [classId, classes.data]);
  const exam = useExam(examId);
  return {
    exams,
    classes,
    exam,
    examId,
    classId,
    setExamId,
    setClassId,
    error: exams.error ?? classes.error ?? exam.error,
  };
}
export function ExamSelectors({
  scope,
  disabled,
  onChange,
}: {
  scope: ReturnType<typeof useExamScope>;
  disabled?: boolean;
  onChange?: () => void;
}) {
  return (
    <>
      <div>
        <p className="mb-2 text-sm font-medium">Exam</p>
        <SelectField
          label="Exam"
          value={scope.examId}
          onChange={(id) => {
            scope.setExamId(id);
            onChange?.();
          }}
          disabled={disabled || scope.exams.isPending}
          options={(scope.exams.data ?? []).map((exam) => ({
            value: exam.id,
            label: `${exam.title} · ${exam.status}`,
          }))}
          placeholder={scope.exams.isPending ? "Loading exams…" : "Choose exam"}
        />
      </div>
      <div>
        <p className="mb-2 text-sm font-medium">Class</p>
        <SelectField
          label="Class"
          value={scope.classId}
          onChange={(id) => {
            scope.setClassId(id);
            onChange?.();
          }}
          disabled={disabled || scope.classes.isPending}
          options={(scope.classes.data ?? []).map((cls) => ({
            value: cls.id,
            label: cls.name,
          }))}
          placeholder={
            scope.classes.isPending ? "Loading classes…" : "Choose class"
          }
        />
      </div>
    </>
  );
}
export function ScopeError({
  scope,
}: {
  scope: ReturnType<typeof useExamScope>;
}) {
  return scope.error ? (
    <ErrorState
      error={scope.error}
      retry={() => {
        void scope.exam.refetch();
        void scope.exams.refetch();
        void scope.classes.refetch();
      }}
    />
  ) : null;
}
