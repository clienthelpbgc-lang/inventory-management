"use client";

import type { ReactNode } from "react";
import { BarChart3, PackageSearch, ShoppingCart, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  ProductHistorySummary,
  ProductMetrics,
} from "../../types/product-details.type";
import { formatCurrency, plural } from "./format";

interface MetricsOverviewProps {
  metrics: ProductMetrics;
  summary: ProductHistorySummary;
  unit: string;
}

export function MetricsOverview({
  metrics,
  summary,
  unit,
}: MetricsOverviewProps) {
  const profitPerUnit =
    metrics.averageSellingPrice - metrics.averagePurchasePrice;
  const totalProfit = profitPerUnit * metrics.totalSoldQty;
  const returnRate =
    metrics.totalSoldQty > 0
      ? (summary.approvedReturnQty / metrics.totalSoldQty) * 100
      : null;

  return (
    <section
      aria-label="Product metrics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <MetricCard
        title="Total Purchased"
        tone="blue"
        icon={<ShoppingCart className="h-[18px] w-[18px]" />}
        value={metrics.totalPurchasedQty.toLocaleString()}
        unit={unit}
        footer={`${formatCurrency(metrics.totalPurchaseValue)} across ${plural(summary.purchaseCount, "order")}`}
      />
      <MetricCard
        title="Total Sold"
        tone="violet"
        icon={<PackageSearch className="h-[18px] w-[18px]" />}
        value={metrics.totalSoldQty.toLocaleString()}
        unit={unit}
        footer={`${formatCurrency(metrics.totalSalesValue)} across ${plural(summary.saleCount, "sale")}`}
      />
      <MetricCard
        title="Total Returned"
        tone="amber"
        icon={<Undo2 className="h-[18px] w-[18px]" />}
        value={summary.approvedReturnQty.toLocaleString()}
        unit={unit}
        footer={[
          returnRate != null ? `${returnRate.toFixed(1)}% of sold` : null,
          plural(summary.returnCount, "return"),
        ]
          .filter(Boolean)
          .join(" · ")}
      />
      <MetricCard
        title="Total Profit"
        tone="emerald"
        icon={<BarChart3 className="h-[18px] w-[18px]" />}
        value={formatCurrency(totalProfit)}
        footer={
          <div className="space-y-1.5 border-t border-emerald-200/70 pt-2.5">
            <PriceRow
              label="Avg. purchase price"
              value={formatCurrency(metrics.averagePurchasePrice, 2)}
            />
            <PriceRow
              label="Avg. selling price"
              value={formatCurrency(metrics.averageSellingPrice, 2)}
            />
          </div>
        }
      />
    </section>
  );
}

const TONES = {
  blue: {
    card: "border-blue-100 bg-blue-50/60",
    icon: "bg-blue-100 text-blue-700",
  },
  violet: {
    card: "border-violet-100 bg-violet-50/60",
    icon: "bg-violet-100 text-violet-700",
  },
  amber: {
    card: "border-amber-100 bg-amber-50/60",
    icon: "bg-amber-100 text-amber-700",
  },
  emerald: {
    card: "border-emerald-100 bg-emerald-50/60",
    icon: "bg-emerald-100 text-emerald-700",
  },
} as const;

function MetricCard({
  title,
  tone,
  icon,
  badge,
  value,
  unit,
  footer,
}: {
  title: string;
  tone: keyof typeof TONES;
  icon: ReactNode;
  badge?: ReactNode;
  value: string;
  unit?: string;
  footer: ReactNode;
}) {
  const t = TONES[tone];
  return (
    <div className={cn("flex flex-col gap-3 rounded-xl border p-5", t.card)}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-lg",
              t.icon,
            )}
          >
            {icon}
          </span>
          <span className="text-sm font-medium text-foreground/80">
            {title}
          </span>
        </div>
        {badge}
      </div>
      <span className="text-[28px] font-semibold leading-9 text-foreground">
        {value}
        {unit && (
          <span className="ml-1 text-sm font-medium text-muted-foreground">
            {unit}
          </span>
        )}
      </span>
      {typeof footer === "string" ? (
        <span className="text-[13px] text-muted-foreground">{footer}</span>
      ) : (
        footer
      )}
    </div>
  );
}

function PriceRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-[13px]">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-foreground">{value}</span>
    </div>
  );
}
