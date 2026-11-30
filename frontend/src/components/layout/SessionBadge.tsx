import { CalendarDays } from "lucide-react";

export function SessionBadge() {
  return (
    <span
      title="The current backend API does not provide academic session information."
      className="hidden items-center gap-2 rounded-full border bg-slate-50 px-3 py-2 text-sm text-muted-foreground xl:inline-flex"
    >
      <CalendarDays className="size-4" />
      Session unavailable
    </span>
  );
}
