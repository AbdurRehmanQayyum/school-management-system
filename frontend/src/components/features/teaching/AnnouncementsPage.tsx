"use client";
import { useState } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import {
  PortalState,
  PortalPager,
  PortalEmpty,
} from "@/components/features/portal/Shared";
import { ScopeChip } from "@/components/features/homework/Shared";
import { workDate } from "@/components/features/homework/format";
import type { PagedResult } from "@/types/api";
import type { Announcement } from "@/types/homework";
import { useTeachingQuery, useTeacherMe } from "./data";
export default function AnnouncementsPage() {
  const [page, setPage] = useState(1),
    me = useTeacherMe(),
    query = useTeachingQuery<PagedResult<Announcement>>("announcements", {
      page,
      pageSize: 20,
    });
  return (
    <>
      <PageHeader
        title="Announcements"
        description="Updates from the school and your assigned classes."
      />
      <PortalState query={query}>
        {(data) => (
          <>
            {data.items.length ? (
              <div className="space-y-4">
                {data.items.map((a) => (
                  <article
                    key={a.id}
                    className="space-y-3 rounded-xl border bg-card p-5"
                  >
                    <div className="flex flex-wrap justify-between gap-3">
                      <ScopeChip
                        classId={a.classId}
                        className={
                          a.classId
                            ? (me.data?.assignments.find(
                                (x) => x.classId === a.classId,
                              )?.className ?? "Assigned class")
                            : undefined
                        }
                      />
                      <time className="text-sm text-muted-foreground">
                        {workDate(a.publishedAt)}
                      </time>
                    </div>
                    <h2 className="text-lg font-semibold">{a.title}</h2>
                    <p className="whitespace-pre-wrap break-words text-sm leading-6">
                      {a.body}
                    </p>
                  </article>
                ))}
              </div>
            ) : (
              <PortalEmpty
                title="No announcements"
                description="School and class announcements will appear here."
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
    </>
  );
}
