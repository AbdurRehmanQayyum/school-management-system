"use client";
import { useState, type ReactNode } from "react";
import { PortalState, PortalEmpty } from "@/components/features/portal/Shared";
import { SelectField } from "@/components/shared/SelectField";
import { useTeacherMe, effectiveAssignments } from "./data";
import type { Assignment, TeacherMe } from "@/types/teachers";
export function TeachingScope({
  children,
}: {
  children: (assignments: Assignment[], me: TeacherMe) => ReactNode;
}) {
  const query = useTeacherMe();
  return (
    <PortalState query={query}>
      {(me) => {
        const rows = effectiveAssignments(me);
        return rows.length ? (
          children(rows, me)
        ) : (
          <PortalEmpty
            title="No assignments yet — contact your admin"
            description="Your teaching workspace will be available when the school assigns a class and subject."
          />
        );
      }}
    </PortalState>
  );
}
export function useAssignedScope(assignments: Assignment[]) {
  const [classChoice, setClass] = useState(""),
    [sectionChoice, setSection] = useState(""),
    [subjectChoice, setSubject] = useState("");
  const classId = assignments.some((a) => a.classId === classChoice)
    ? classChoice
    : (assignments[0]?.classId ?? "");
  const sections = assignments.filter((a) => a.classId === classId);
  const sectionId = sections.some((a) => a.sectionId === sectionChoice)
    ? sectionChoice
    : (sections[0]?.sectionId ?? "");
  const subjects = sections.filter((a) => a.sectionId === sectionId);
  const subjectId = subjects.some((a) => a.subjectId === subjectChoice)
    ? subjectChoice
    : (subjects[0]?.subjectId ?? "");
  return {
    classId,
    sectionId,
    subjectId,
    setClass: (v: string) => {
      setClass(v);
      setSection("");
      setSubject("");
    },
    setSection: (v: string) => {
      setSection(v);
      setSubject("");
    },
    setSubject,
  };
}
export function AssignedSelectors({
  assignments,
  scope,
  subject = false,
  disabled = false,
}: {
  assignments: Assignment[];
  scope: ReturnType<typeof useAssignedScope>;
  subject?: boolean;
  disabled?: boolean;
}) {
  const unique = (rows: Assignment[], kind: "class" | "section" | "subject") =>
    Array.from(
      new Map(
        rows.map((a) => [
          a[(kind + "Id") as "classId"],
          {
            value: a[(kind + "Id") as "classId"],
            label: a[(kind + "Name") as "className"],
          },
        ]),
      ).values(),
    );
  return (
    <div className="mb-5 grid gap-4 rounded-xl border bg-card p-4 sm:grid-cols-3">
      <div>
        <p className="mb-2 text-sm font-medium">Class</p>
        <SelectField
          label="Class"
          value={scope.classId}
          onChange={scope.setClass}
          disabled={disabled}
          options={unique(assignments, "class")}
        />
      </div>
      <div>
        <p className="mb-2 text-sm font-medium">Section</p>
        <SelectField
          label="Section"
          value={scope.sectionId}
          onChange={scope.setSection}
          disabled={disabled}
          options={unique(
            assignments.filter((a) => a.classId === scope.classId),
            "section",
          )}
        />
      </div>
      {subject && (
        <div>
          <p className="mb-2 text-sm font-medium">Subject</p>
          <SelectField
            label="Subject"
            value={scope.subjectId}
            onChange={scope.setSubject}
            disabled={disabled}
            options={unique(
              assignments.filter(
                (a) =>
                  a.classId === scope.classId &&
                  a.sectionId === scope.sectionId,
              ),
              "subject",
            )}
          />
        </div>
      )}
    </div>
  );
}
