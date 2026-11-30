"use client";

import Link from "next/link";
import { useState } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/PageHeader";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { ErrorState } from "@/components/shared/ErrorState";
import { useStudent } from "@/hooks/use-students";
import { StudentProfileCard } from "./StudentProfileCard";
import { StudentTabs } from "./StudentTabs";
import { StudentForm } from "./StudentForm";

export function StudentProfile({ id }: { id: string }) {
  const query = useStudent(id);
  const [editing, setEditing] = useState(false);
  if (query.isPending) return <LoadingSkeleton rows={7} />;
  if (query.isError)
    return (
      <ErrorState error={query.error} retry={() => void query.refetch()} />
    );
  return (
    <>
      <Link
        href="/dashboard/students"
        className="mb-5 inline-flex text-sm font-medium text-primary hover:underline"
      >
        All students
      </Link>
      <PageHeader
        title="Student profile"
        description="The details that support a student’s school journey."
        action={
          <Button variant="outline" onClick={() => setEditing(true)}>
            <Pencil className="size-4" />
            Edit details
          </Button>
        }
      />
      <StudentProfileCard student={query.data} />
      <StudentTabs />
      {editing && (
        <StudentForm
          campusId={query.data.campusId}
          admissionSuggestion={query.data.admissionNo}
          student={query.data}
          onClose={() => setEditing(false)}
        />
      )}
    </>
  );
}
