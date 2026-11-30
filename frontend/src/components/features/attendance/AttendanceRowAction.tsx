"use client";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { CalendarCheck2 } from "lucide-react";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { canViewAttendance } from "./roles";
export function AttendanceRowAction({ studentId }: { studentId: string }) {
  return canViewAttendance(useSession().data?.user.role) ? (
    <DropdownMenuItem asChild>
      <Link href={`/dashboard/students/${studentId}/attendance`}>
        <CalendarCheck2 className="size-4" />
        Attendance
      </Link>
    </DropdownMenuItem>
  ) : null;
}
