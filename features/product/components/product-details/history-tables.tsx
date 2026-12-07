"use client";

import { useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  PackagePlus,
  PackageSearch,
  ShoppingCart,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import {
  HISTORY_PAGE_SIZE,
  prefetchProductHistory,
  useProductHistory,
  type HistoryDateRange,
} from "../../hooks/use-product-history";
import type {
  ProductHistorySummary,
  ProductHistoryType,
} from "../../types/product-details.type";
import type { ProductSupplier } from "../../types/product.types";
import {
  SALE_RETURN_STATUS_CONFIG,
  SALE_RETURN_TYPE,
} from "@/features/returns/constants/sale-return-status";
import { SuppliersTable } from "./suppliers-list";
import { formatCurrency, formatDate } from "./format";
import { TablePagination } from "./table-pagination";
import { HistoryDateFilter } from "./history-date-filter";
import { HistoryExportButton } from "./history-export-button";

type TabId = ProductHistoryType | "supplier";

interface HistoryTablesProps {
  productId: string;
  productName: string;
  summary: ProductHistorySummary;
  suppliers: ProductSupplier[];
}

export function HistoryTables({
  productId,
  productName,
  summary,
  suppliers,
}: HistoryTablesProps) {
  const [tab, setTab] = useState<TabId>("purchase");
  // One range shared by every history tab.
  const [range, setRange] = useState<HistoryDateRange>({});
  // Remount the table when the range changes so it goes back to page 1.
  const rangeKey = `${range.startDate ?? ""}_${range.endDate ?? ""}`;
  const queryClient = useQueryClient();

  // Warm the cache on hover/focus so switching tabs feels instant.
  const prefetch = (type: TabId) => {
    if (type === "supplier") return;
    prefetchProductHistory(queryClient, productId, type, range);
  };

  const tabs: {
    id: TabId;
    label: string;
    icon: LucideIcon;
    color: string;
    count: number;
  }[] = [
    {
      id: "purchase",
      label: "Purchase / Incoming",
      icon: ShoppingCart,
      color: "text-blue-600",
      count: summary.purchaseCount,
    },
    {
      id: "sale",
      label: "Selling / Outgoing",
      icon: PackageSearch,
      color: "text-violet-600",
      count: summary.saleCount,
    },
    {
      id: "return",
      label: "Returns",
      icon: Undo2,
      color: "text-amber-600",
      count: summary.returnCount,
    },
    {
      id: "supplier",
      label: "Suppliers",
      icon: PackagePlus,
      color: "text-teal-600",
      count: suppliers.length,
    },
  ];

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div
          role="tablist"
          aria-label="Product history"
          className="inline-flex flex-wrap gap-1 rounded-lg bg-muted p-1"
        >
          {tabs.map((t) => {
            const selected = t.id === tab;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                id={`history-tab-${t.id}`}
                aria-selected={selected}
                aria-controls={`history-panel-${t.id}`}
                onClick={() => setTab(t.id)}
                onPointerEnter={() => prefetch(t.id)}
                onFocus={() => prefetch(t.id)}
                className={cn(
                  "inline-flex h-9 items-center gap-2 rounded-md px-3.5 text-sm font-medium transition-colors",
                  selected
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <t.icon
                  aria-hidden="true"
                  className={cn(
                    "h-4 w-4",
                    selected ? t.color : "text-muted-foreground",
                  )}
                />
                {t.label}
                <span className="text-xs text-muted-foreground">
                  {t.count.toLocaleString()}
                </span>
              </button>
            );
          })}
        </div>
        {tab !== "supplier" && (
          <div className="flex flex-wrap items-center gap-2">
            <HistoryDateFilter value={range} onChange={setRange} />
            <HistoryExportButton
              productId={productId}
              productName={productName}
              type={tab}
              range={range}
            />
          </div>
        )}
      </div>

      <div
        role="tabpanel"
        id={`history-panel-${tab}`}
        aria-labelledby={`history-tab-${tab}`}
      >
        {tab === "purchase" && (
          <PurchaseTable key={rangeKey} productId={productId} range={range} />
        )}
        {tab === "sale" && (
          <SaleTable key={rangeKey} productId={productId} range={range} />
        )}
        {tab === "return" && (
          <ReturnTable key={rangeKey} productId={productId} range={range} />
        )}
        {tab === "supplier" && <SuppliersTable suppliers={suppliers} />}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

type Column = { label: string; align?: "left" | "right" };

function HistoryTableShell({
  columns,
  query,
  rows,
  emptyText,
  footer,
  children,
}: {
  columns: Column[];
  query: {
    isPending: boolean;
    isError: boolean;
    isPlaceholderData: boolean;
    error: unknown;
    refetch: () => void;
  };
  rows?: unknown[];
  emptyText: string;
  footer?: ReactNode;
  children: ReactNode;
}) {
  if (query.isError) {
    return (
      <div className="flex flex-col items-center gap-3 py-10 text-center">
        <p className="text-sm text-destructive">
          {query.error instanceof Error
            ? query.error.message
            : "Failed to load history."}
        </p>
        <Button variant="outline" size="sm" onClick={() => query.refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  if (!query.isPending && rows?.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-muted-foreground">
        {emptyText}
      </p>
    );
  }

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="bg-muted/40 text-muted-foreground">
              {columns.map((col) => (
                <th
                  key={col.label}
                  className={cn(
                    "px-4 py-3 font-medium",
                    col.align === "right" ? "text-right" : "text-left",
                  )}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody
            aria-busy={query.isPending || query.isPlaceholderData}
            className={cn(
              "transition-opacity",
              query.isPlaceholderData && "opacity-50",
            )}
          >
            {query.isPending
              ? Array.from({ length: 5 }).map((_, row) => (
                  <tr key={row} className="border-t border-border/60">
                    {columns.map((col) => (
                      <td key={col.label} className="px-4 py-3.5">
                        <Skeleton
                          className={cn(
                            "h-4 w-full max-w-[120px]",
                            col.align === "right" && "ml-auto",
                          )}
                        />
                      </td>
                    ))}
                  </tr>
                ))
              : children}
          </tbody>
        </table>
      </div>
      {!query.isPending && footer}
    </>
  );
}

const rowClass =
  "border-t border-border/60 transition-colors hover:bg-muted/30";
const cell = "px-4 py-3.5";

/* ------------------------------------------------------------------ */

function PurchaseTable({
  productId,
  range,
}: {
  productId: string;
  range: HistoryDateRange;
}) {
  const [page, setPage] = useState(1);
  const query = useProductHistory(productId, "purchase", page, range);
  const rows = query.data?.data;

  return (
    <HistoryTableShell
      query={query}
      rows={rows}
      emptyText={
        range.startDate || range.endDate
          ? "No purchases in this date range."
          : "No purchases recorded for this product."
      }
      footer={
        <TablePagination
          page={page}
          totalPages={query.data?.totalPages ?? 1}
          total={query.data?.total ?? 0}
          pageSize={HISTORY_PAGE_SIZE}
          start={(page - 1) * HISTORY_PAGE_SIZE}
          label="purchases"
          onPageChange={setPage}
        />
      }
      columns={[
        { label: "Date" },
        { label: "Purchase No." },
        { label: "Supplier" },
        { label: "Qty", align: "right" },
        { label: "Unit Price", align: "right" },
        { label: "Total", align: "right" },
        { label: "Invoice" },
      ]}
    >
      {rows?.map((item, index) => (
        <tr key={(page - 1) * HISTORY_PAGE_SIZE + index} className={rowClass}>
          <td className={cn(cell, "text-muted-foreground")}>
            {formatDate(item.purchaseDate)}
          </td>
          <td className={cn(cell, "font-medium text-foreground")}>
            {item.purchaseNumber}
          </td>
          <td className={cn(cell, "text-foreground")}>
            {item.supplier.supplierName}
          </td>
          <td className={cn(cell, "text-right text-foreground")}>
            {item.purchaseQty.toLocaleString()}
          </td>
          <td className={cn(cell, "text-right text-foreground")}>
            {formatCurrency(item.purchasePrice, 2)}
          </td>
          <td className={cn(cell, "text-right font-medium text-foreground")}>
            {formatCurrency(item.purchaseQty * item.purchasePrice)}
          </td>
          <td className={cn(cell, "text-muted-foreground")}>
            {item.invoiceNumber || item.challanNumber || "—"}
          </td>
        </tr>
      ))}
    </HistoryTableShell>
  );
}

function SaleTable({
  productId,
  range,
}: {
  productId: string;
  range: HistoryDateRange;
}) {
  const [page, setPage] = useState(1);
  const query = useProductHistory(productId, "sale", page, range);
  const rows = query.data?.data;

  return (
    <HistoryTableShell
      query={query}
      rows={rows}
      emptyText={
        range.startDate || range.endDate
          ? "No sales in this date range."
          : "No sales recorded for this product."
      }
      footer={
        <TablePagination
          page={page}
          totalPages={query.data?.totalPages ?? 1}
          total={query.data?.total ?? 0}
          pageSize={HISTORY_PAGE_SIZE}
          start={(page - 1) * HISTORY_PAGE_SIZE}
          label="sales"
          onPageChange={setPage}
        />
      }
      columns={[
        { label: "Date" },
        { label: "Sale No." },
        { label: "Sold To" },
        { label: "Qty", align: "right" },
        { label: "Selling Price", align: "right" },
        { label: "Total", align: "right" },
        { label: "Invoice" },
      ]}
    >
      {rows?.map((item, index) => (
        <tr key={(page - 1) * HISTORY_PAGE_SIZE + index} className={rowClass}>
          <td className={cn(cell, "text-muted-foreground")}>
            {formatDate(item.saleDate)}
          </td>
          <td className={cn(cell, "font-medium text-foreground")}>
            {item.saleNumber}
          </td>
          <td className={cn(cell, "text-foreground")}>{item.soldTo || "—"}</td>
          <td className={cn(cell, "text-right text-foreground")}>
            {item.saleQty.toLocaleString()}
          </td>
          <td className={cn(cell, "text-right text-foreground")}>
            {formatCurrency(item.sellingPrice, 2)}
          </td>
          <td className={cn(cell, "text-right font-medium text-foreground")}>
            {formatCurrency(item.saleQty * item.sellingPrice)}
          </td>
          <td className={cn(cell, "text-muted-foreground")}>
            {item.invoiceNumber || item.challanNumber || "—"}
          </td>
        </tr>
      ))}
    </HistoryTableShell>
  );
}

function ReturnTable({
  productId,
  range,
}: {
  productId: string;
  range: HistoryDateRange;
}) {
  const [page, setPage] = useState(1);
  const query = useProductHistory(productId, "return", page, range);
  const rows = query.data?.data;

  return (
    <HistoryTableShell
      query={query}
      rows={rows}
      emptyText={
        range.startDate || range.endDate
          ? "No returns in this date range."
          : "No returns recorded for this product."
      }
      footer={
        <TablePagination
          page={page}
          totalPages={query.data?.totalPages ?? 1}
          total={query.data?.total ?? 0}
          pageSize={HISTORY_PAGE_SIZE}
          start={(page - 1) * HISTORY_PAGE_SIZE}
          label="returns"
          onPageChange={setPage}
        />
      }
      columns={[
        { label: "Date" },
        { label: "Return No." },
        { label: "Against Sale" },
        { label: "Returned By" },
        { label: "Qty", align: "right" },
        { label: "Reason" },
        { label: "Status" },
      ]}
    >
      {rows?.map((item, index) => {
        const status = SALE_RETURN_STATUS_CONFIG[item.status];
        return (
          <tr key={(page - 1) * HISTORY_PAGE_SIZE + index} className={rowClass}>
            <td className={cn(cell, "text-muted-foreground")}>
              {formatDate(item.returnDate)}
            </td>
            <td className={cn(cell, "font-medium text-foreground")}>
              {item.returnNumber}
            </td>
            <td className={cn(cell, "text-muted-foreground")}>
              {item.returnType === SALE_RETURN_TYPE.DIRECT
                ? "Direct"
                : item.saleNumber || "—"}
            </td>
            <td className={cn(cell, "text-foreground")}>
              {item.returnedBy || "—"}
            </td>
            <td className={cn(cell, "text-right text-foreground")}>
              {item.returnQty.toLocaleString()}
            </td>
            <td className={cn(cell, "max-w-[220px]")}>
              <span
                className="block truncate text-foreground"
                title={item.reason}
              >
                {item.reason || "—"}
              </span>
            </td>
            <td className={cell}>
              <Badge
                variant="outline"
                className={cn("rounded-full", status?.className)}
              >
                {status?.label ?? item.status}
              </Badge>
            </td>
          </tr>
        );
      })}
    </HistoryTableShell>
  );
}
