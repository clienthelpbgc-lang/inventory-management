"use client";

import { useMutation } from "@tanstack/react-query";
import axios from "axios";
import { format, parseISO } from "date-fns";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { createPDF } from "@/lib/create-pdf";
import {
  SALE_RETURN_STATUS_CONFIG,
  SALE_RETURN_TYPE,
} from "@/features/returns/constants/sale-return-status";

import type { HistoryDateRange } from "../../hooks/use-product-history";
import type {
  Paginated,
  ProductHistoryMap,
  ProductHistoryType,
} from "../../types/product-details.type";

// jsPDF's built-in fonts have no ₹ glyph, so amounts are plain numbers and
// the currency goes in the column header (same as the other exports).
const amount = (n: number) =>
  n.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const qty = (n: number) => Number(n).toLocaleString("en-IN");
const day = (d: Date | string) => format(new Date(d), "dd MMM yyyy");

const TITLES: Record<ProductHistoryType, string> = {
  purchase: "Incoming",
  sale: "Outgoing",
  return: "Returns",
};

function periodLabel({ startDate, endDate }: HistoryDateRange) {
  if (!startDate && !endDate) return "Period: All time";
  const from = startDate
    ? format(parseISO(startDate), "dd MMM yyyy")
    : "Beginning";
  const to = endDate ? format(parseISO(endDate), "dd MMM yyyy") : "Today";
  return `Period: ${from} - ${to}`;
}

function slug(text: string) {
  return (
    text
      .trim()
      .replace(/[^a-z0-9]+/gi, "-")
      .replace(/^-|-$/g, "") || "product"
  );
}

function buildTable(type: ProductHistoryType, rows: unknown[]) {
  switch (type) {
    case "purchase": {
      const data = rows as ProductHistoryMap["purchase"];
      let totalQty = 0;
      let totalValue = 0;
      const body = data.map((r, i) => {
        const q = Number(r.purchaseQty);
        const value = q * Number(r.purchasePrice);
        totalQty += q;
        totalValue += value;
        return [
          i + 1,
          day(r.purchaseDate),
          r.purchaseNumber,
          r.supplier.supplierName,
          qty(q),
          amount(Number(r.purchasePrice)),
          amount(value),
          r.invoiceNumber || r.challanNumber || "-",
        ];
      });
      body.push([
        "",
        "",
        "",
        "Total",
        qty(totalQty),
        "",
        amount(totalValue),
        "",
      ]);
      return {
        headers: [
          "Sr",
          "Date",
          "Purchase #",
          "Supplier",
          "Qty",
          "Unit Price (Rs)",
          "Total (Rs)",
          "Invoice",
        ],
        body,
      };
    }
    case "sale": {
      const data = rows as ProductHistoryMap["sale"];
      let totalQty = 0;
      let totalValue = 0;
      const body = data.map((r, i) => {
        const q = Number(r.saleQty);
        const value = q * Number(r.sellingPrice);
        totalQty += q;
        totalValue += value;
        return [
          i + 1,
          day(r.saleDate),
          r.saleNumber,
          r.soldTo || "-",
          qty(q),
          amount(Number(r.sellingPrice)),
          amount(value),
          r.invoiceNumber || r.challanNumber || "-",
        ];
      });
      body.push([
        "",
        "",
        "",
        "Total",
        qty(totalQty),
        "",
        amount(totalValue),
        "",
      ]);
      return {
        headers: [
          "Sr",
          "Date",
          "Sale #",
          "Sold To",
          "Qty",
          "Selling Price (Rs)",
          "Total (Rs)",
          "Invoice",
        ],
        body,
      };
    }
    case "return": {
      const data = rows as ProductHistoryMap["return"];
      let totalQty = 0;
      const body = data.map((r, i) => {
        totalQty += Number(r.returnQty);
        return [
          i + 1,
          day(r.returnDate),
          r.returnNumber,
          r.returnType === SALE_RETURN_TYPE.DIRECT
            ? "Direct"
            : r.saleNumber || "-",
          r.returnedBy || "-",
          qty(r.returnQty),
          r.reason || "-",
          SALE_RETURN_STATUS_CONFIG[r.status]?.label ?? r.status,
        ];
      });
      body.push(["", "", "", "", "Total", qty(totalQty), "", ""]);
      return {
        headers: [
          "Sr",
          "Date",
          "Return #",
          "Against Sale",
          "Returned By",
          "Qty",
          "Reason",
          "Status",
        ],
        body,
      };
    }
  }
}

export function HistoryExportButton({
  productId,
  productName,
  type,
  range,
}: {
  productId: string;
  productName: string;
  type: ProductHistoryType;
  range: HistoryDateRange;
}) {
  const exportHistory = useMutation({
    mutationFn: async () => {
      const { data } = await axios.get(
        `/api/product/detail/${productId}/history/${type}/export`,
        { params: { startDate: range.startDate, endDate: range.endDate } },
      );
      return data.data as Paginated<unknown>;
    },
  });

  const handleExport = async () => {
    try {
      const result = await exportHistory.mutateAsync();
      const { headers, body } = buildTable(type, result.data);

      createPDF({
        title: `${productName} - ${TITLES[type]} Report`,
        subtitle: `${periodLabel(range)}   |   ${result.total.toLocaleString("en-IN")} record${result.total === 1 ? "" : "s"}`,
        fileName: `${slug(productName)}_${TITLES[type].toLowerCase()}_${range.startDate ?? "all"}_to_${range.endDate ?? format(new Date(), "yyyy-MM-dd")}.pdf`,
        headers,
        rows: body,
      });
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? (error.response?.data?.error?.message ??
          error.response?.data?.message)
        : undefined;
      toast.error(message ?? "Failed to export PDF");
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleExport}
      disabled={exportHistory.isPending}
      className="h-9 gap-2"
    >
      {exportHistory.isPending ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          Exporting...
        </>
      ) : (
        <>
          <Download className="h-4 w-4" />
          Export PDF
        </>
      )}
    </Button>
  );
}
