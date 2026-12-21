"use client";
import type { ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { workDate } from "./format";

export function WorkDialog({
  title,
  description,
  onClose,
  children,
}: {
  title: string;
  description: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-dvh overflow-y-auto max-sm:inset-0 max-sm:h-dvh max-sm:max-w-full max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-none sm:max-h-[90dvh] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
export function ScopeChip({
  classId,
  className,
}: {
  classId: string | null;
  className?: string;
}) {
  return (
    <Badge variant={classId ? "outline" : "secondary"}>
      {classId ? (className ?? "Your child's class") : "Whole school"}
    </Badge>
  );
}
export function WorkActions({
  title,
  onEdit,
  onDelete,
}: {
  title: string;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex gap-2">
      <Button
        variant="outline"
        size="sm"
        aria-label={"Edit " + title}
        onClick={onEdit}
      >
        Edit
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="text-destructive"
        aria-label={"Delete " + title}
        onClick={onDelete}
      >
        Delete
      </Button>
    </div>
  );
}
export const WorkDate = ({ value }: { value: string | null }) => (
  <span className="whitespace-nowrap">{value ? workDate(value) : "Never"}</span>
);
export function AccessDenied() {
  return (
    <div role="alert" className="rounded-xl border bg-card p-8">
      <h1 className="text-xl font-semibold">Access restricted</h1>
      <p className="mt-2 text-muted-foreground">
        Your account does not have access to this area.
      </p>
    </div>
  );
}
