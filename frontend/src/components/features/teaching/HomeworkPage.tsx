"use client";
import { StatusBadge as SharedStatusBadge } from "@/components/shared/StatusBadge";

import { useState } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  PortalState,
  PortalPager,
  PortalEmpty,
} from "@/components/features/portal/Shared";
import { workDate, todayUTC } from "@/components/features/homework/format";
import type { Assignment } from "@/types/teachers";
import type { Homework } from "@/types/homework";
import type { PagedResult } from "@/types/api";
import { TeachingScope, AssignedSelectors, useAssignedScope } from "./Shared";
import { useTeachingQuery } from "./data";
import { HomeworkForm } from "./HomeworkForm";
function HomeworkList({ assignments }: { assignments: Assignment[] }) {
  const scope = useAssignedScope(assignments),
    [page, setPage] = useState(1),
    [dialog, setDialog] = useState<Homework | "new" | null>(null),
    query = useTeachingQuery<PagedResult<Homework>>("homework", {
      classId: scope.classId,
      sectionId: scope.sectionId,
      subjectId: scope.subjectId,
      page,
      pageSize: 20,
    });
  return (
    <>
      <div className="mb-5 flex justify-end">
        <Button onClick={() => setDialog("new")}>Create homework</Button>
      </div>
      <AssignedSelectors
        assignments={assignments}
        scope={{
          ...scope,
          setClass: (v) => {
            scope.setClass(v);
            setPage(1);
          },
          setSection: (v) => {
            scope.setSection(v);
            setPage(1);
          },
          setSubject: (v) => {
            scope.setSubject(v);
            setPage(1);
          },
        }}
        subject
      />
      <PortalState query={query}>
        {(data) => (
          <>
            {data.items.length ? (
              <div className="space-y-4">
                {data.items.map((h) => (
                  <article
                    key={h.id}
                    className={
                      "space-y-3 rounded-xl border bg-card p-5 " +
                      (h.dueDate < todayUTC()
                        ? "border-amber-300 bg-amber-50/50"
                        : "")
                    }
                  >
                    <div className="flex flex-wrap justify-between gap-3">
                      <h2 className="text-lg font-semibold">{h.title}</h2>
                      {h.dueDate < todayUTC() && (
                        <SharedStatusBadge status={"OVERDUE"}>
                          Overdue
                        </SharedStatusBadge>
                      )}
                    </div>
                    <p className="whitespace-pre-wrap break-words text-sm leading-6">
                      {h.description}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Assigned {workDate(h.assignedDate)} · Due{" "}
                      {workDate(h.dueDate)}
                    </p>
                    <Button
                      variant="outline"
                      aria-label={"Edit " + h.title}
                      onClick={() => setDialog(h)}
                    >
                      Edit
                    </Button>
                  </article>
                ))}
              </div>
            ) : (
              <PortalEmpty
                title="No homework for this assignment"
                description="Create homework for this class, section and subject."
              />
            )}
            <PortalPager
              page={page}
              total={data.total}
              pageSize={20}
              onChange={setPage}
            />
          </>
        )}
      </PortalState>
      {dialog && (
        <HomeworkForm
          assignments={assignments}
          homework={dialog === "new" ? undefined : dialog}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  );
}
export default function HomeworkPage() {
  return (
    <>
      <PageHeader
        title="Homework"
        description="Create and edit homework for your assigned class, section and subject. Contact the office to remove an item."
      />
      <TeachingScope>
        {(assignments) => <HomeworkList assignments={assignments} />}
      </TeachingScope>
    </>
  );
}
