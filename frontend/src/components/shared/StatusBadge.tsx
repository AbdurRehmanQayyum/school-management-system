import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { statusTone } from "./status";
import { cn } from "@/lib/utils";
export function StatusBadge({
  status,
  children,
  className,
}: {
  status: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <Badge
      variant="outline"
      data-status={status}
      className={cn("status-badge", statusTone(status), className)}
    >
      {children ?? status}
    </Badge>
  );
}
