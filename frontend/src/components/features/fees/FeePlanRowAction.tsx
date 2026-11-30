"use client";
import Link from "next/link";
import { ReceiptText } from "lucide-react";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { useFeePermission } from "./FeesShared";
export function FeePlanRowAction({ studentId }: { studentId: string }) {
  return useFeePermission() ? (
    <DropdownMenuItem asChild>
      <Link href={`/dashboard/students/${studentId}/fees`}>
        <ReceiptText className="size-4" />
        Fee Plan
      </Link>
    </DropdownMenuItem>
  ) : null;
}
