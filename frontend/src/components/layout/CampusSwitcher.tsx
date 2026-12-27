"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Building2 } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useActiveCampus } from "@/lib/campus-context";
import { toast } from "@/hooks/use-toast";

export function CampusSwitcher() {
  const { campuses, campusId } = useActiveCampus();
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [pending, startTransition] = useTransition();
  async function change(value: string) {
    setSaving(true);
    try {
      const response = await fetch("/api/active-campus", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ campusId: value }),
      });
      if (!response.ok)
        throw new Error("Could not switch campuses. Please try again.");
      startTransition(() => router.refresh());
    } catch (error) {
      toast({
        title:
          error instanceof Error ? error.message : "Could not switch campus.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  }
  return (
    <div className="flex min-w-0 max-w-full items-center gap-2.5">
      <span className="hidden rounded-lg bg-secondary p-2 text-primary sm:block">
        <Building2 className="size-4" />
      </span>
      <div className="min-w-0">
        <p className="mb-1 hidden text-xs font-medium uppercase tracking-wider text-muted-foreground sm:block">
          Active campus
        </p>
        <Select
          value={campusId}
          onValueChange={change}
          disabled={saving || pending || campuses.length < 2}
        >
          <SelectTrigger
            aria-label="Active campus"
            className="h-8 w-[130px] max-w-full border-0 bg-transparent p-0 font-medium shadow-none sm:w-[200px]"
          >
            <SelectValue placeholder="No campus available" />
          </SelectTrigger>
          <SelectContent>
            {campuses.map((campus) => (
              <SelectItem key={campus.id} value={campus.id}>
                {campus.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
