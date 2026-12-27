"use client";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable } from "@/components/shared/DataTable";
import { PortalState } from "@/components/features/portal/Shared";
import { WorkDialog } from "@/components/features/homework/Shared";
import type { Assignment } from "@/types/teachers";
import { useRoster } from "./data";
import { TeachingScope } from "./Shared";
function ClassCard({
  rows,
  onOpen,
}: {
  rows: Assignment[];
  onOpen: () => void;
}) {
  const query = useRoster(rows[0]);
  return (
    <article className="space-y-4 rounded-xl border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="text-lg font-semibold">
          {rows[0].className} · {rows[0].sectionName}
        </h2>
        {rows.some((a) => a.isClassTeacher) && <Badge>Class Teacher</Badge>}
      </div>
      <div className="flex flex-wrap gap-2">
        {rows.map((a) => (
          <Badge variant="outline" key={a.id}>
            {a.subjectName}
          </Badge>
        ))}
      </div>
      <PortalState query={query} variant="compact">
        {(data) => (
          <p className="text-sm text-muted-foreground">{data.total} students</p>
        )}
      </PortalState>
      <Button
        variant="outline"
        onClick={onOpen}
        aria-label={
          "View roster for " + rows[0].className + " " + rows[0].sectionName
        }
      >
        View roster
      </Button>
    </article>
  );
}
function Roster({
  assignment,
  onClose,
}: {
  assignment: Assignment;
  onClose: () => void;
}) {
  const [page, setPage] = useState(1),
    query = useRoster(assignment, page);
  return (
    <WorkDialog
      title={assignment.className + " · " + assignment.sectionName + " roster"}
      description="Current active students. Contact the office to update student details."
      onClose={onClose}
    >
      <PortalState query={query}>
        {(data) => (
          <DataTable
            items={data.items.map((s) => ({ ...s, id: s.studentId }))}
            emptyTitle="No students in this section"
            emptyDescription="The school office manages student admissions."
            columns={[
              { id: "roll", header: "Roll", cell: (s) => s.rollNo ?? "—" },
              { id: "name", header: "Name", cell: (s) => s.name },
              {
                id: "father",
                header: "Father name",
                cell: (s) => s.fatherName,
              },
              { id: "phone", header: "Phone", cell: (s) => s.phone ?? "—" },
            ]}
            pagination={{
              page,
              pageSize: 20,
              total: data.total,
              onChange: setPage,
            }}
          />
        )}
      </PortalState>
    </WorkDialog>
  );
}
export default function ClassesPage() {
  const [chosen, setChosen] = useState<Assignment | null>(null);
  return (
    <>
      <PageHeader
        title="My Classes"
        description="Your teaching assignments and student rosters."
      />
      <TeachingScope>
        {(rows) => {
          const groups = Array.from(
            Map.groupBy(rows, (a) => a.classId + "/" + a.sectionId).values(),
          );
          return (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {groups.map((group) => (
                <ClassCard
                  key={group[0].id}
                  rows={group}
                  onOpen={() => setChosen(group[0])}
                />
              ))}
            </div>
          );
        }}
      </TeachingScope>
      {chosen && <Roster assignment={chosen} onClose={() => setChosen(null)} />}
    </>
  );
}
