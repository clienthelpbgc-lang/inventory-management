"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export const PAGE_SIZE = 10;

/** Client-side paging over an already-loaded list. */
export function usePagination<T>(items: T[] | undefined, pageSize = PAGE_SIZE) {
  const [page, setPage] = useState(1);
  const total = items?.length ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  // Clamp in case the list shrinks after a refetch.
  const current = Math.min(page, totalPages);
  const start = (current - 1) * pageSize;
  const rows = items?.slice(start, start + pageSize);

  return { page: current, setPage, totalPages, total, start, pageSize, rows };
}

export function TablePagination({
  page,
  totalPages,
  total,
  start,
  pageSize,
  label,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  start: number;
  pageSize: number;
  label: string;
  onPageChange: (page: number) => void;
}) {
  if (total === 0) return null;
  const end = Math.min(start + pageSize, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-[13px] text-muted-foreground">
      <span>
        Showing {start + 1}–{end} of {total.toLocaleString()} {label}
      </span>
      {totalPages > 1 && (
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            Previous
          </Button>
          <span className="px-1">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
