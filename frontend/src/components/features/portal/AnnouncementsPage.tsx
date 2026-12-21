"use client";
import { useEffect, useState } from "react";
import { ScopeChip } from "@/components/features/homework/Shared";
import { financeDate } from "@/components/features/finance/format";
import { PortalEmpty, PortalHeading, PortalPager, PortalState } from "./Shared";
import { usePortalAnnouncements, usePortalOverview } from "./data";

export function PortalAnnouncementsPage() {
  const [page, setPage] = useState(1),
    query = usePortalAnnouncements(page),
    overview = usePortalOverview();
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id.startsWith("notice-"))
      document.getElementById(id)?.setAttribute("open", "");
  }, [query.data]);
  return (
    <>
      <PortalHeading
        title="Announcements"
        description="The latest notices for your school and your child's class."
      />
      <PortalState query={query}>
        {(data) => (
          <>
            {data.items.length ? (
              <div className="grid gap-4">
                {data.items.map((notice) => (
                  <details
                    key={notice.id}
                    id={"notice-" + notice.id}
                    className="group scroll-mt-5 rounded-2xl border bg-card"
                  >
                    <summary className="min-h-11 cursor-pointer list-none p-5 [&::-webkit-details-marker]:hidden">
                      <div className="mb-3 flex flex-wrap items-center gap-2">
                        <ScopeChip
                          classId={notice.classId}
                          className={overview.data?.student.className}
                        />
                        <span className="text-xs text-muted-foreground">
                          {financeDate(notice.publishedAt)}
                        </span>
                      </div>
                      <h2 className="font-semibold">{notice.title}</h2>
                      <p className="mt-3 text-xs font-medium text-primary group-open:hidden">
                        Read announcement
                      </p>
                      <p className="mt-3 hidden text-xs font-medium text-primary group-open:block">
                        Close announcement
                      </p>
                    </summary>
                    <p className="whitespace-pre-wrap break-words border-t px-5 py-4 text-sm leading-7">
                      {notice.body}
                    </p>
                  </details>
                ))}
              </div>
            ) : (
              <PortalEmpty
                title="No announcements yet"
                description="School-wide and class notices will be shared here."
              />
            )}
            <PortalPager
              page={page}
              pageSize={10}
              total={data.total}
              onChange={setPage}
            />
          </>
        )}
      </PortalState>
    </>
  );
}
