"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Users,
  School,
  Layers3,
  LibraryBig,
  Plus,
  UserRoundPlus,
  BookOpen,
  Sprout,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { ErrorState } from "@/components/shared/ErrorState";
import { browserApi } from "@/lib/api-browser";
import { queryKeys } from "@/lib/queries";
import { useActiveCampus } from "@/lib/campus-context";
import { initials, formatDate } from "@/lib/utils";
import type { Overview as OverviewData } from "@/types/api";

export function Overview({ username }: { username: string }) {
  const { campusId, campuses } = useActiveCampus();
  const query = useQuery({
    queryKey: queryKeys.overview(campusId),
    queryFn: ({ signal }) =>
      browserApi<OverviewData>("/overview", { query: { campusId }, signal }),
    enabled: Boolean(campusId),
  });
  if (query.isError)
    return (
      <ErrorState error={query.error} retry={() => void query.refetch()} />
    );
  const data = query.data;
  const stats = [
    {
      label: "Active students",
      value: data?.activeStudents,
      icon: Users,
      note: "Learning, growing, belonging",
      color: "bg-secondary text-primary",
    },
    {
      label: "Classes",
      value: data?.classes.length,
      icon: School,
      note: "Spaces for every stage",
      color: "bg-secondary text-primary",
    },
    {
      label: "Sections",
      value: data?.sections,
      icon: Layers3,
      note: "Classrooms, brought together",
      color: "bg-teal-50 text-teal-600",
    },
    {
      label: "Subjects",
      value: data?.subjects,
      icon: LibraryBig,
      note: "A world of things to learn",
      color: "bg-amber-50 text-amber-700",
    },
  ];
  return (
    <>
      <PageHeader
        title={`Welcome back, ${username}.`}
        description="Here’s a little perspective on your school day."
        eyebrow={campuses.find((item) => item.id === campusId)?.name}
        action={
          <Button asChild>
            <Link href="/dashboard/students">
              <UserRoundPlus className="size-4" />
              Manage students
            </Link>
          </Button>
        }
      />
      <section
        aria-label="Campus overview"
        className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {stats.map((stat) => (
          <Card key={stat.label} className="stat-card gap-4 py-5 shadow-xs">
            <CardContent className="px-5">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-muted-foreground">
                  {stat.label}
                </p>
                <span className={`rounded-xl p-2.5 ${stat.color}`}>
                  <stat.icon className="size-5" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-semibold tracking-tight tabular-nums">
                {query.isPending ? (
                  <span
                    className="block h-9 w-24 animate-pulse rounded bg-muted"
                    aria-label="Loading statistic"
                  />
                ) : (
                  (stat.value ?? "—")
                )}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">{stat.note}</p>
            </CardContent>
          </Card>
        ))}
      </section>
      <section className="mb-7 overflow-hidden rounded-2xl border border-border bg-accent px-6 py-7 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:px-8">
        <div className="max-w-xl">
          <p className="mb-2 flex items-center gap-2 text-sm font-medium text-primary">
            <Sprout className="size-4" />
            Good foundations. Brighter futures.
          </p>
          <h2 className="text-xl font-semibold tracking-tight">
            A well-organized school makes room for more.
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Keep your classes connected and student records close, so you can
            focus on the people behind the numbers.
          </p>
        </div>
        <Button
          asChild
          variant="outline"
          className="mt-5 shrink-0 border-border bg-white sm:mt-0"
        >
          <Link href="/dashboard/classes">
            <Plus className="size-4" />
            Organize classes
          </Link>
        </Button>
      </section>
      <div className="grid gap-6 xl:grid-cols-[1.25fr_1fr]">
        <Card className="gap-0 shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between border-b pb-5">
            <div>
              <CardTitle className="text-base">Your classes</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                A place for every student to grow.
              </p>
            </div>
            <Link
              href="/dashboard/classes"
              className="text-sm font-medium text-primary hover:underline"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {query.isPending ? (
              <div className="p-5">
                <LoadingSkeleton rows={3} />
              </div>
            ) : !data?.classes.length ? (
              <EmptyState
                title="Set the stage for learning"
                description="Add your first class and build a home for your students."
                action={
                  <Button asChild>
                    <Link href="/dashboard/classes">Add a class</Link>
                  </Button>
                }
              />
            ) : (
              <div className="divide-y">
                {data.classes.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-4 px-6 py-4"
                  >
                    <div className="flex items-center gap-3">
                      <span className="rounded-xl bg-slate-50 p-2.5 text-muted-foreground">
                        <School className="size-5" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold" title={item.name}>
                          {item.name}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {item.sectionCount} sections · Level {item.level}
                        </p>
                      </div>
                    </div>
                    <Badge variant="secondary" className="font-medium">
                      {item.studentCount} students
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        <Card className="gap-0 shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between border-b pb-5">
            <div>
              <CardTitle className="text-base">Recent admissions</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                New faces in your school community.
              </p>
            </div>
            <Link
              href="/dashboard/students"
              className="text-sm font-medium text-primary hover:underline"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {query.isPending ? (
              <div className="p-5">
                <LoadingSkeleton rows={3} />
              </div>
            ) : !data?.recentStudents.length ? (
              <EmptyState
                title="Welcome your first student"
                description="Their school journey starts with an admission."
                action={
                  <Button asChild>
                    <Link href="/dashboard/students">Admit a student</Link>
                  </Button>
                }
              />
            ) : (
              <div className="divide-y">
                {data.recentStudents.map((student) => (
                  <Link
                    key={student.id}
                    href={`/dashboard/students/${student.id}`}
                    className="flex items-center justify-between gap-4 px-6 py-4 transition-colors hover:bg-slate-50"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-primary">
                        {initials(student.name)}
                      </span>
                      <div className="min-w-0">
                        <p
                          className="truncate text-sm font-semibold"
                          title={student.name}
                        >
                          {student.name}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {student.className} · {student.sectionName}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {formatDate(student.admissionDate)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      <p className="mt-7 flex items-center gap-2 text-sm text-muted-foreground">
        <BookOpen className="size-4" />
        Every detail here belongs to your selected campus.
      </p>
    </>
  );
}
