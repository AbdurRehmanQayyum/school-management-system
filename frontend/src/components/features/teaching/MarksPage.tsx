"use client";
import { useState } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { PortalState } from "@/components/features/portal/Shared";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { Assignment } from "@/types/teachers";
import type { MarksSheet } from "@/types/exams";
import { TeachingScope, AssignedSelectors, useAssignedScope } from "./Shared";
import { useTeachingQuery } from "./data";
import { MarksEditor } from "./MarksEditor";
function Marks({ assignments }: { assignments: Assignment[] }) {
  const scope = useAssignedScope(assignments),
    [input, setInput] = useState(""),
    [opened, setOpened] = useState(""),
    [dirty, setDirty] = useState(false);
  const sheet = useTeachingQuery<MarksSheet>(
    "marks-sheet",
    { id: opened },
    !!opened,
    "exams/" + opened + "/marks",
  );
  const matches =
    sheet.data?.class.id === scope.classId &&
    sheet.data?.subject.id === scope.subjectId;
  return (
    <>
      <AssignedSelectors
        assignments={assignments}
        scope={scope}
        subject
        disabled={dirty}
      />
      <form
        className="mb-6 flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (/^[A-Za-z0-9_-]{1,100}$/.test(input)) setOpened(input);
        }}
      >
        <label className="min-w-0 flex-1 space-y-2">
          <span className="text-sm font-medium">Exam subject ID</span>
          <Input
            aria-label="Exam subject ID"
            required
            pattern="[A-Za-z0-9_-]{1,100}"
            value={input}
            disabled={dirty}
            onChange={(e) => setInput(e.target.value)}
          />
        </label>
        <Button type="submit" disabled={dirty}>
          Open marks sheet
        </Button>
        <p className="w-full text-sm text-muted-foreground">
          Ask the school office for the exam subject ID. Marks cover this class
          subject across sections.
        </p>
      </form>
      {opened ? (
        <PortalState query={sheet}>
          {(data) =>
            matches ? (
              <>
                <p className="mb-4 text-sm font-medium">
                  {data.exam.title} · {data.exam.status}
                </p>
                <MarksEditor
                  key={data.examSubjectId + sheet.dataUpdatedAt}
                  sheet={data}
                  onDirty={setDirty}
                />
              </>
            ) : (
              <p role="alert" className="rounded-xl border bg-card p-5">
                This sheet does not match the selected assigned class and
                subject. Choose the matching assignment or open another sheet.
              </p>
            )
          }
        </PortalState>
      ) : (
        <p className="rounded-xl border bg-card p-6 text-muted-foreground">
          Select your assigned subject, then open its exam marks sheet.
        </p>
      )}
    </>
  );
}
export default function MarksPage() {
  return (
    <>
      <PageHeader
        title="Marks"
        description="Enter marks for assigned class subjects. Published exams are locked."
      />
      <TeachingScope>
        {(assignments) => <Marks assignments={assignments} />}
      </TeachingScope>
    </>
  );
}
