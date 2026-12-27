"use client";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ApiError, errorMessage } from "@/lib/api-error";
import type { MarksSheet } from "@/types/exams";
import { useTeachingWrite } from "./data";
import { LockedBanner } from "@/components/features/exams/Shared";
import { marksLabel } from "@/components/features/exams/format";
import {
  markIssue,
  markPayload,
  type MarkDraft,
} from "@/components/features/exams/validation";
export function MarksEditor({
  sheet,
  onDirty,
}: {
  sheet: MarksSheet;
  onDirty: (dirty: boolean) => void;
}) {
  const canWrite = true,
    locked = sheet.exam.status === "PUBLISHED",
    write = useTeachingWrite<{ saved: number; updated: number }>("exams");
  const initial = () =>
    sheet.students.map((student) => ({
      studentId: student.studentId,
      marks: student.marks === null ? "" : student.marks.toFixed(2),
      isAbsent: student.isAbsent,
      remarks: student.remarks ?? "",
    }));
  const [rows, setRows] = useState<MarkDraft[]>(initial),
    [dirty, setDirty] = useState(false),
    [serverError, setServerError] = useState(""),
    [serverRows, setServerRows] = useState<Record<string, string>>({});
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  useEffect(() => {
    onDirty(false);
    return () => onDirty(false);
  }, [onDirty]);
  const update = (index: number, patch: Partial<MarkDraft>) => {
    setRows((previous) =>
      previous.map((row, offset) =>
        offset === index ? { ...row, ...patch } : row,
      ),
    );
    setDirty(true);
    onDirty(true);
    setServerError("");
    setServerRows({});
  };
  const issues = rows.map(
    (row, index) =>
      markIssue(row, sheet.totalMarks) ??
      (row.marks === "" && sheet.students[index].marks !== null
        ? "An existing mark cannot be cleared. Enter 0 or mark absent."
        : undefined),
  );
  const entered = rows.filter((row) => row.marks !== "").length;
  const assessed = rows
    .filter((row, index) => row.marks !== "" && !row.isAbsent && !issues[index])
    .map((row) => Number(row.marks));
  const pending = write.isPending,
    editable = canWrite && !locked;
  const move = (index: number, direction: number) => {
    for (
      let next = index + direction;
      next >= 0 && next < rows.length;
      next += direction
    ) {
      const input = inputs.current[next];
      if (input && !input.disabled) {
        input.focus();
        input.select();
        return;
      }
    }
  };
  return (
    <form
      noValidate
      onSubmit={async (event) => {
        event.preventDefault();
        if (!editable || pending) return;
        if (issues.some(Boolean)) {
          inputs.current[issues.findIndex(Boolean)]?.focus();
          return;
        }
        const entries = markPayload(rows);
        if (!entries.length) {
          setServerError("Enter at least one mark or absence before saving.");
          return;
        }
        try {
          const result = await write.mutateAsync({
            path: `/${sheet.examSubjectId}/marks`,
            method: "POST",
            body: { examSubjectId: sheet.examSubjectId, entries },
          });
          setDirty(false);
          onDirty(false);
          setServerError("");
          toast.success(`${result.saved} saved, ${result.updated} updated`);
        } catch (error) {
          setServerError(errorMessage(error));
          if (error instanceof ApiError) {
            const messages: Record<string, string> = {};
            for (const [field, values] of Object.entries(
              error.problem.errors ?? {},
            )) {
              const match = /entries\[(\d+)\]/i.exec(field);
              if (match && entries[Number(match[1])])
                messages[entries[Number(match[1])].studentId] =
                  values.join(" ");
            }
            setServerRows(messages);
          }
        }
      }}
    >
      {locked && <LockedBanner />}
      {!canWrite && (
        <p className="mb-4 text-sm text-muted-foreground">
          You have read-only access to this marks sheet.
        </p>
      )}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">
            {sheet.subject.name} · {sheet.class.name}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Total {marksLabel(sheet.totalMarks)} · Passing{" "}
            {marksLabel(sheet.passingMarks)}
          </p>
        </div>
        <Badge variant="outline" aria-label="Entry progress">
          {entered}/{rows.length} entered
        </Badge>
      </div>
      {editable && (
        <p className="mb-4 text-sm leading-6 text-muted-foreground">
          Blank rows stay unentered and are omitted from this save. Enter 0 for
          an assessed zero. Absent subjects have 0 marks and are excluded from
          totals. Use Enter or ↑/↓ to move between marks.
        </p>
      )}
      {serverError && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          {serverError}
        </div>
      )}
      {!rows.length ? (
        <EmptyState
          title="No students in this class"
          description="Active students and students with existing exam marks appear here."
        />
      ) : (
        <div className="exam-grid-wrapper">
          <table className="exam-marks-grid">
            <thead>
              <tr>
                {["Roll", "Student", "Marks", "Absent", "Remarks"].map(
                  (label) => (
                    <th key={label} scope="col">
                      {label}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => {
                const student = sheet.students[index],
                  issue = issues[index] ?? serverRows[row.studentId],
                  errorId = `marks-error-${student.studentId}`;
                return (
                  <tr
                    key={row.studentId}
                    aria-label={`Marks for ${student.name}`}
                  >
                    <td data-label="Roll">{student.rollNo ?? "—"}</td>
                    <td data-label="Student">
                      <p className="font-medium">{student.name}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Section {student.sectionName}
                      </p>
                    </td>
                    <td data-label="Marks">
                      <Input
                        ref={(node) => {
                          inputs.current[index] = node;
                        }}
                        aria-label={`Marks for ${student.name}`}
                        aria-invalid={Boolean(issue)}
                        aria-describedby={issue ? errorId : undefined}
                        type="number"
                        inputMode="decimal"
                        min="0"
                        max={Math.min(sheet.totalMarks, 999.99)}
                        step="0.01"
                        value={row.marks}
                        placeholder="Unentered"
                        disabled={!editable || row.isAbsent || pending}
                        onChange={(event) =>
                          update(index, { marks: event.target.value })
                        }
                        onBlur={() => {
                          if (
                            row.marks !== "" &&
                            !markIssue(row, sheet.totalMarks)
                          )
                            setRows((previous) =>
                              previous.map((item, offset) =>
                                offset === index
                                  ? {
                                      ...item,
                                      marks: Number(item.marks).toFixed(2),
                                    }
                                  : item,
                              ),
                            );
                        }}
                        onKeyDown={(event) => {
                          if (
                            ["Enter", "ArrowDown", "ArrowUp"].includes(
                              event.key,
                            )
                          ) {
                            event.preventDefault();
                            move(
                              index,
                              event.key === "ArrowUp" || event.shiftKey
                                ? -1
                                : 1,
                            );
                          }
                        }}
                      />
                      {issue && (
                        <p
                          id={errorId}
                          role="alert"
                          className="mt-2 max-w-60 text-sm text-red-700"
                        >
                          {issue}
                        </p>
                      )}
                    </td>
                    <td data-label="Absent">
                      <label className="flex min-h-10 items-center gap-2">
                        <input
                          aria-label={`Absent ${student.name}`}
                          type="checkbox"
                          checked={row.isAbsent}
                          disabled={!editable || pending}
                          onChange={(event) =>
                            update(index, {
                              isAbsent: event.target.checked,
                              ...(event.target.checked
                                ? { marks: "0.00" }
                                : {}),
                            })
                          }
                        />
                        <span className="text-sm">Absent</span>
                      </label>
                    </td>
                    <td data-label="Remarks">
                      <Input
                        aria-label={`Remarks for ${student.name}`}
                        maxLength={200}
                        value={row.remarks}
                        disabled={!editable || pending}
                        onChange={(event) =>
                          update(index, { remarks: event.target.value })
                        }
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <div
        className="mt-4 flex flex-wrap gap-x-6 gap-y-2 rounded-xl border bg-slate-50 p-4 text-sm"
        aria-label="Marks summary"
      >
        <strong>Marks summary</strong>
        <span>
          Min: {marksLabel(assessed.length ? Math.min(...assessed) : null)}
        </span>
        <span>
          Max: {marksLabel(assessed.length ? Math.max(...assessed) : null)}
        </span>
        <span>
          Average:{" "}
          {marksLabel(
            assessed.length
              ? assessed.reduce((sum, value) => sum + value, 0) /
                  assessed.length
              : null,
          )}
        </span>
        <span>
          Passed: {assessed.filter((mark) => mark >= sheet.passingMarks).length}
          /{assessed.length}
        </span>
      </div>
      {editable && rows.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button
            type="submit"
            disabled={pending || issues.some(Boolean)}
            loading={pending}
          >
            {"Save marks"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!dirty || pending}
            onClick={() => {
              setRows(initial());
              setDirty(false);
              onDirty(false);
              setServerError("");
              setServerRows({});
            }}
          >
            Discard changes
          </Button>
          {dirty && (
            <span className="text-sm text-amber-800">
              Unsaved changes · save or discard before changing selection
            </span>
          )}
        </div>
      )}
    </form>
  );
}
