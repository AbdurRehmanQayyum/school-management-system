"use client";

import type { ReactNode } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { EmptyState } from "./EmptyState";
import { LoadingSkeleton } from "./LoadingSkeleton";
import { cn } from "@/lib/utils";

const isNumericColumn = (id: string) =>
  /amount|balance|salary|collection|income|expense|net|paid|total|discount/i.test(
    id,
  ) && !/paidto|paidby/i.test(id);

export interface Column<T> {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  className?: string;
}
export function DataTable<T extends { id: string }>({
  items,
  columns,
  loading,
  emptyTitle = "Nothing here yet",
  emptyDescription = "Add your first record to get started.",
  emptyAction,
  pagination,
}: {
  items: T[];
  columns: Column<T>[];
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  pagination?: {
    page: number;
    pageSize: number;
    total: number;
    onChange: (page: number) => void;
  };
}) {
  if (loading) return <LoadingSkeleton columns={columns.length} />;
  if (!items.length)
    return (
      <div className="rounded-xl border bg-card">
        <EmptyState
          title={emptyTitle}
          description={emptyDescription}
          action={emptyAction}
        />
      </div>
    );
  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
      <Table className="[&_td:first-child]:sticky [&_td:first-child]:left-0 [&_td:first-child]:z-10 [&_td:first-child]:bg-card [&_th:first-child]:sticky [&_th:first-child]:left-0 [&_th:first-child]:z-20 [&_th:first-child]:bg-slate-50">
        <TableHeader>
          <TableRow className="bg-slate-50 hover:bg-slate-50">
            {columns.map((column) => (
              <TableHead
                key={column.id}
                scope="col"
                className={cn(
                  "h-12 px-5 text-sm font-medium text-muted-foreground",
                  isNumericColumn(column.id) && "text-right",
                  column.className,
                )}
              >
                {column.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((row) => (
            <TableRow key={row.id} className="hover:bg-slate-50/70">
              {columns.map((column) => {
                const content = column.cell(row);
                return (
                  <TableCell
                    key={column.id}
                    data-row-actions={column.id === "actions" ? "" : undefined}
                    className={cn(
                      "h-[76px] px-5 text-sm",
                      isNumericColumn(column.id) && "text-right tabular-nums",
                      column.className,
                    )}
                  >
                    <div
                      title={typeof content === "string" ? content : undefined}
                      className={
                        /name/i.test(column.id)
                          ? "max-w-56 truncate"
                          : undefined
                      }
                    >
                      {content}
                    </div>
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {pagination && (
        <div className="flex flex-wrap items-center justify-between gap-4 border-t px-5 py-4">
          <p className="text-sm text-muted-foreground">
            Showing {(pagination.page - 1) * pagination.pageSize + 1}–
            {Math.min(pagination.page * pagination.pageSize, pagination.total)}{" "}
            of {pagination.total}
          </p>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page <= 1}
              onClick={() => pagination.onChange(pagination.page - 1)}
            >
              Previous
            </Button>
            <span className="text-sm">
              Page {pagination.page} of{" "}
              {Math.max(1, Math.ceil(pagination.total / pagination.pageSize))}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={
                pagination.page * pagination.pageSize >= pagination.total
              }
              onClick={() => pagination.onChange(pagination.page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
