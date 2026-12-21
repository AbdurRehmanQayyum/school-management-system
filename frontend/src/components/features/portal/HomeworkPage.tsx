"use client";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/shared/FormField";
import { cn } from "@/lib/utils";
import type { PortalRange } from "@/types/portal";
import { homeworkRangeSchema } from "@/components/features/homework/validation";
import {
  homeworkBucket,
  workDate,
} from "@/components/features/homework/format";
import { PortalEmpty, PortalHeading, PortalPager, PortalState } from "./Shared";
import { usePortalHomework, usePortalReports } from "./data";

export function PortalHomeworkPage() {
  const [range, setRange] = useState<PortalRange>({ page: 1, pageSize: 20 }),
    [from, setFrom] = useState(""),
    [to, setTo] = useState(""),
    [error, setError] = useState("");
  const query = usePortalHomework(range),
    reports = usePortalReports(1);
  const subjectNames = new Map(
    (reports.data?.items ?? []).flatMap((card) =>
      card.subjects.map(
        (subject) => [subject.subject.id, subject.subject.name] as const,
      ),
    ),
  );
  return (
    <>
      <PortalHeading
        title="Homework"
        description="What's due, what's next, and the work your child can start today."
      />
      <form
        noValidate
        className="mb-6 grid gap-3 rounded-2xl border bg-card p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          const result = homeworkRangeSchema.safeParse({ from, to });
          if (!result.success) {
            setError(result.error.issues[0].message);
            return;
          }
          setError("");
          setRange({
            from: from || undefined,
            to: to || undefined,
            page: 1,
            pageSize: 20,
          });
        }}
      >
        <FormField id="portal-homework-from" label="Assigned from">
          <Input
            id="portal-homework-from"
            type="date"
            className="min-h-11"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
          />
        </FormField>
        <FormField id="portal-homework-to" label="Assigned to" error={error}>
          <Input
            id="portal-homework-to"
            type="date"
            className="min-h-11"
            value={to}
            onChange={(event) => setTo(event.target.value)}
          />
        </FormField>
        <Button variant="outline" type="submit" className="min-h-11">
          Apply range
        </Button>
      </form>
      {reports.error && (
        <p role="status" className="mb-4 text-sm text-muted-foreground">
          Subject names are unavailable.{" "}
          <button
            className="min-h-11 text-primary underline"
            onClick={() => void reports.refetch()}
          >
            Try again
          </button>
        </p>
      )}
      <PortalState query={query}>
        {(data) => (
          <>
            {!data.items.length ? (
              <PortalEmpty
                title="No homework in this range"
                description="Choose another assigned-date range or check back for new class work."
              />
            ) : (
              <div className="space-y-7">
                {(["Overdue", "Today", "Upcoming"] as const).map((bucket) => {
                  const items = data.items.filter(
                    (item) => homeworkBucket(item.dueDate) === bucket,
                  );
                  return items.length ? (
                    <section key={bucket} aria-label={bucket + " homework"}>
                      <h2
                        className={cn(
                          "mb-3 flex items-center gap-2 text-lg font-semibold",
                          bucket === "Overdue" && "text-amber-800",
                        )}
                      >
                        {bucket}
                        <Badge variant="outline">{items.length}</Badge>
                      </h2>
                      <div className="grid gap-3">
                        {items.map((item) => (
                          <details
                            key={item.id}
                            className={cn(
                              "group rounded-2xl border bg-card",
                              bucket === "Overdue" &&
                                "border-amber-200 bg-amber-50/50",
                            )}
                          >
                            <summary className="min-h-11 cursor-pointer list-none p-5 [&::-webkit-details-marker]:hidden">
                              <div className="mb-3 flex flex-wrap items-center gap-2">
                                <Badge variant="secondary">
                                  {subjectNames.get(item.subjectId) ??
                                    "Subject not provided"}
                                </Badge>
                                <span className="text-xs text-muted-foreground">
                                  Due {workDate(item.dueDate)}
                                </span>
                              </div>
                              <h3 className="font-semibold">{item.title}</h3>
                              <p className="mt-2 text-sm text-muted-foreground">
                                Assigned {workDate(item.assignedDate)} → Due{" "}
                                {workDate(item.dueDate)}
                              </p>
                              <p className="mt-3 text-xs font-medium text-primary group-open:hidden">
                                Show instructions
                              </p>
                              <p className="mt-3 hidden text-xs font-medium text-primary group-open:block">
                                Hide instructions
                              </p>
                            </summary>
                            <p className="whitespace-pre-wrap break-words border-t px-5 py-4 text-sm leading-7">
                              {item.description}
                            </p>
                          </details>
                        ))}
                      </div>
                    </section>
                  ) : null;
                })}
              </div>
            )}
            <PortalPager
              page={range.page ?? 1}
              pageSize={20}
              total={data.total}
              onChange={(page) => setRange({ ...range, page })}
            />
          </>
        )}
      </PortalState>
    </>
  );
}
