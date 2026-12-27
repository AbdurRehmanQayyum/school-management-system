"use client";
import { useState } from "react";
import { toast } from "sonner";
import { WorkDialog } from "@/components/features/homework/Shared";
import { PortalState } from "@/components/features/portal/Shared";
import { SelectField } from "@/components/shared/SelectField";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api-error";
import type {
  AssignmentInput,
  Teacher,
  TeacherOptions,
} from "@/types/teachers";
import { useAssignments, useTeacherOptions, useTeacherWrite } from "./data";
const blank = (): AssignmentInput => ({
  classId: "",
  sectionId: "",
  subjectId: "",
  isClassTeacher: false,
  sessionId: null,
});
function AssignmentEditor({
  teacher,
  initial,
  options,
  onClose,
}: {
  teacher: Teacher;
  initial: AssignmentInput[];
  options: TeacherOptions;
  onClose: () => void;
}) {
  const [rows, setRows] = useState(initial),
    [error, setError] = useState("");
  const write = useTeacherWrite();
  const update = (i: number, patch: Partial<AssignmentInput>) => {
    setRows((prev) => prev.map((r, j) => (i === j ? { ...r, ...patch } : r)));
    setError("");
  };
  return (
    <form
      className="space-y-5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (rows.some((r) => !r.classId || !r.sectionId || !r.subjectId)) {
          setError("Choose a class, section and subject for every row.");
          return;
        }
        const combos = rows.map((r) =>
          [r.classId, r.sectionId, r.subjectId].join("/"),
        );
        if (new Set(combos).size !== combos.length) {
          setError("Each class-section-subject combination must be unique.");
          return;
        }
        try {
          await write.mutateAsync({
            path: "/" + teacher.id + "/assignments",
            method: "PUT",
            body: {
              items: rows.map(
                ({
                  classId,
                  sectionId,
                  subjectId,
                  isClassTeacher,
                  sessionId,
                }) => ({
                  classId,
                  sectionId,
                  subjectId,
                  isClassTeacher,
                  sessionId,
                }),
              ),
            },
          });
          toast.success("Assignments replaced");
          onClose();
        } catch (e) {
          setError(errorMessage(e));
        }
      }}
    >
      <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
        Save replaces the whole assignment set. Removing every row clears all
        assignments.
      </p>
      {rows.length === 0 && <p>No assignments yet. Add a row to begin.</p>}
      {rows.map((r, i) => (
        <fieldset
          key={i}
          className="space-y-4 rounded-xl border p-4"
          disabled={write.isPending}
        >
          <legend className="px-2 text-sm font-medium">
            Assignment {i + 1}
          </legend>
          <div className="grid gap-3 sm:grid-cols-3">
            <SelectField
              label={"Class for assignment " + (i + 1)}
              value={r.classId}
              onChange={(v) =>
                update(i, { classId: v, sectionId: "", subjectId: "" })
              }
              options={options.classes.map((c) => ({
                value: c.id,
                label: c.name,
              }))}
            />
            <SelectField
              label={"Section for assignment " + (i + 1)}
              value={r.sectionId}
              onChange={(v) => update(i, { sectionId: v })}
              disabled={!r.classId}
              options={options.sections
                .filter((s) => s.classId === r.classId)
                .map((s) => ({ value: s.id, label: s.name }))}
            />
            <SelectField
              label={"Subject for assignment " + (i + 1)}
              value={r.subjectId}
              onChange={(v) => update(i, { subjectId: v })}
              disabled={!r.classId}
              options={options.subjects
                .filter((s) => s.classId === r.classId)
                .map((s) => ({ value: s.id, label: s.name }))}
            />
          </div>
          <SelectField
            label={"Session for assignment " + (i + 1)}
            value={r.sessionId ?? "ALL"}
            onChange={(v) => update(i, { sessionId: v === "ALL" ? null : v })}
            options={[
              { value: "ALL", label: "All sessions" },
              ...(options.activeSession
                ? [
                    {
                      value: options.activeSession.id,
                      label: options.activeSession.name,
                    },
                  ]
                : []),
              ...(r.sessionId && r.sessionId !== options.activeSession?.id
                ? [
                    {
                      value: r.sessionId,
                      label: "Existing session (unchanged)",
                    },
                  ]
                : []),
            ]}
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex min-h-11 items-center gap-3">
              <input
                type="checkbox"
                checked={r.isClassTeacher}
                onChange={(e) =>
                  update(i, { isClassTeacher: e.target.checked })
                }
              />
              Class teacher
            </label>
            <Button
              type="button"
              variant="outline"
              aria-label={"Remove assignment " + (i + 1)}
              onClick={() => setRows((prev) => prev.filter((_, j) => j !== i))}
            >
              Remove
            </Button>
          </div>
        </fieldset>
      ))}
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={write.isPending || rows.length >= 1000}
          onClick={() => setRows((prev) => [...prev, blank()])}
        >
          Add assignment
        </Button>
        <Button
          type="submit"
          disabled={write.isPending}
          loading={write.isPending}
        >
          {"Save assignments"}
        </Button>
      </div>
    </form>
  );
}
export function Assignments({
  teacher,
  onClose,
}: {
  teacher: Teacher;
  onClose: () => void;
}) {
  const assignments = useAssignments(teacher.id),
    options = useTeacherOptions();
  return (
    <WorkDialog
      title={"Assignments · " + teacher.name}
      description="Choose teaching subjects and the optional homeroom responsibility."
      onClose={onClose}
    >
      <PortalState query={assignments}>
        {(rows) => (
          <PortalState query={options}>
            {(opts) => (
              <AssignmentEditor
                teacher={teacher}
                initial={rows}
                options={opts}
                onClose={onClose}
              />
            )}
          </PortalState>
        )}
      </PortalState>
    </WorkDialog>
  );
}
