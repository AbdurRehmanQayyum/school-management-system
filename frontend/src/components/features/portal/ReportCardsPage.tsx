"use client";
import { StatusBadge as SharedStatusBadge } from "@/components/shared/StatusBadge";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { Badge } from "@/components/ui/badge";
import { ReportCardSheet } from "@/components/features/exams/ReportCard";
import { ordinal } from "@/components/features/exams/format";
import { financeDate } from "@/components/features/finance/format";
import {
  PortalBack,
  PortalEmpty,
  PortalHeading,
  PortalLink,
  PortalPager,
  PortalState,
} from "./Shared";
import { usePortalReports, usePortalReport } from "./data";

export function PortalReportCardsPage() {
  const [page, setPage] = useState(1),
    query = usePortalReports(page);
  return (
    <>
      <PortalHeading
        title="Report Cards"
        description="Published results and progress, shared by your school."
      />
      <PortalState query={query}>
        {(data) => (
          <>
            {data.items.length ? (
              <div className="grid gap-4 md:grid-cols-2">
                {data.items.map((card) => (
                  <PortalLink
                    key={card.exam.id}
                    href={"/portal/report-cards/" + card.exam.id}
                    className="border bg-card p-5"
                  >
                    <h2 className="font-semibold">{card.exam.title}</h2>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {financeDate(card.exam.startDate)} ·{" "}
                      {card.student.className} / {card.student.sectionName}
                    </p>
                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      <strong className="text-2xl">
                        {card.totals.percentage}%
                      </strong>
                      <SharedStatusBadge status={card.totals.grade}>
                        {card.totals.grade}
                      </SharedStatusBadge>
                      <span className="text-sm text-muted-foreground">
                        {ordinal(card.totals.position)} of{" "}
                        {card.totals.classSize}
                      </span>
                    </div>
                  </PortalLink>
                ))}
              </div>
            ) : (
              <PortalEmpty
                title="No published report cards yet"
                description="Your child's report cards will appear when the school publishes the results."
              />
            )}
            <PortalPager
              page={page}
              total={data.total}
              pageSize={10}
              onChange={setPage}
            />
          </>
        )}
      </PortalState>
    </>
  );
}
export function PortalReportCardDetail({ id }: { id: string }) {
  const query = usePortalReport(id),
    session = useSession().data;
  return (
    <>
      <PortalBack href="/portal/report-cards" label="All report cards" />
      <PortalHeading
        title="Report card"
        description="Your child's published subject results and class position."
      />
      <PortalState query={query}>
        {(card) => (
          <ReportCardSheet
            card={card}
            school={{ name: session?.user.schoolName ?? "Your school" }}
          />
        )}
      </PortalState>
    </>
  );
}
