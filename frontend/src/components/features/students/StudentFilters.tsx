"use client";

import { Search, SlidersHorizontal } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/shared/SelectField";
import { useClasses } from "@/hooks/use-classes";
import { useSections } from "@/hooks/use-sections";
import type { StudentFilters as Filters } from "@/types/api";

export function StudentFilters({
  filters,
  onChange,
  search,
  onSearch,
}: {
  filters: Filters;
  onChange: (next: Partial<Filters>) => void;
  search: string;
  onSearch: (value: string) => void;
}) {
  const classes = useClasses(filters.campusId);
  const sections = useSections(filters.classId ?? "");
  return (
    <section
      aria-label="Student filters"
      className="mb-5 rounded-xl border bg-card p-4"
    >
      <details open>
        <summary className="mb-3 flex min-h-11 cursor-pointer items-center text-sm font-medium md:hidden">
          Filters
        </summary>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(180px,1.5fr)_1fr_1fr_1fr_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3.5 size-4 text-muted-foreground" />
            <Input
              aria-label="Search students"
              placeholder="Search name or admission no."
              value={search}
              onChange={(event) => onSearch(event.target.value)}
              className="h-11 pl-9"
            />
          </div>
          <SelectField
            label="Filter by class"
            value={filters.classId || "ALL"}
            onChange={(value) =>
              onChange({
                classId: value === "ALL" ? undefined : value,
                sectionId: undefined,
              })
            }
            options={[
              { value: "ALL", label: "All classes" },
              ...(classes.data ?? []).map((item) => ({
                value: item.id,
                label: item.name,
              })),
            ]}
          />
          <SelectField
            label="Filter by section"
            value={filters.sectionId || "ALL"}
            disabled={!filters.classId}
            onChange={(value) =>
              onChange({ sectionId: value === "ALL" ? undefined : value })
            }
            options={[
              { value: "ALL", label: "All sections" },
              ...(sections.data ?? []).map((item) => ({
                value: item.id,
                label: `Section ${item.name}`,
              })),
            ]}
          />
          <SelectField
            label="Filter by status"
            value={filters.status ?? "ACTIVE"}
            onChange={(value) =>
              onChange({ status: value as "ACTIVE" | "LEFT" | "ALL" })
            }
            options={[
              { value: "ACTIVE", label: "Active students" },
              { value: "LEFT", label: "Left students" },
              { value: "ALL", label: "All statuses" },
            ]}
          />
          <Button
            variant="ghost"
            className="h-11 px-3 text-muted-foreground"
            aria-label="Reset student filters"
            onClick={() => {
              onSearch("");
              onChange({
                classId: undefined,
                sectionId: undefined,
                status: "ACTIVE",
                search: "",
              });
            }}
          >
            <SlidersHorizontal className="size-4" />
            <span className="md:hidden">Reset filters</span>
          </Button>
        </div>
      </details>
    </section>
  );
}
