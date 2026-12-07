"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { ImageOff } from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { ProductDashboard } from "../../types/product-details.type";
import { formatCurrency, formatDate } from "./format";

interface ProductHeaderProps {
  product: ProductDashboard;
}

export function ProductHeader({ product }: ProductHeaderProps) {
  const { productOverview, metrics } = product;
  const unit = productOverview.unit;

  // Max 5 images per product; the main image is also one of the thumbnails.
  const images = (productOverview.images ?? []).slice(0, 5);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const activeImage = images[activeImageIndex] ?? images[0];

  const totalValue =
    metrics.unitCost != null ? metrics.unitCost * metrics.currentStock : null;

  const stockStatus =
    metrics.currentStock > productOverview.maxOrderQty
      ? { label: "Excess stock", className: "bg-sky-50 text-sky-700" }
      : metrics.currentStock < productOverview.minOrderQty
        ? { label: "Low stock", className: "bg-red-50 text-red-700" }
        : { label: "In stock", className: "bg-emerald-50 text-emerald-700" };

  const meta = [
    productOverview.location && `Location ${productOverview.location}`,
    productOverview.lastUpdatedAt &&
      `Last updated ${formatDate(productOverview.lastUpdatedAt)}`,
  ].filter(Boolean);

  return (
    <section className="flex flex-col gap-8 rounded-xl border border-border bg-card p-6 md:flex-row">
      {/* Product images */}
      <div className="w-full shrink-0 space-y-3 md:w-[300px]">
        <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-border bg-muted">
          {activeImage ? (
            <Image
              src={activeImage}
              alt={productOverview.name}
              fill
              sizes="(min-width: 768px) 300px, 100vw"
              className="object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted-foreground">
              <ImageOff className="h-10 w-10" />
              <span className="text-xs">No image</span>
            </div>
          )}
        </div>

        {images.length > 1 && (
          <div className="grid grid-cols-5 gap-2">
            {images.map((image, index) => (
              <button
                key={image + index}
                type="button"
                aria-label={`Show image ${index + 1}`}
                onClick={() => setActiveImageIndex(index)}
                className={cn(
                  "relative aspect-square overflow-hidden rounded-lg border bg-muted transition-colors",
                  index === activeImageIndex
                    ? "border-primary ring-1 ring-primary"
                    : "border-border hover:border-primary/50",
                )}
              >
                <Image
                  src={image}
                  alt=""
                  fill
                  sizes="56px"
                  className="object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Product info */}
      <div className="flex min-w-0 flex-1 flex-col gap-6">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="rounded-full">
              {productOverview.category}
            </Badge>
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-xs font-medium",
                stockStatus.className,
              )}
            >
              {stockStatus.label}
            </span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-[28px] sm:leading-9">
            {productOverview.name}
          </h1>
          {meta.length > 0 && (
            <p className="text-sm text-muted-foreground">{meta.join(" · ")}</p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-3">
          <StatCell
            label="Current Stock"
            value={metrics.currentStock.toLocaleString()}
            unit={unit}
            large
          />
          <StatCell
            label="Unit Cost"
            value={
              metrics.unitCost != null
                ? formatCurrency(metrics.unitCost, 2)
                : "N/A"
            }
            large
          />
          <StatCell
            label="Total Value"
            value={totalValue != null ? formatCurrency(totalValue) : "N/A"}
            large
            muted
          />
          <StatCell
            label="Reorder Qty"
            value={productOverview.reorderQty.toLocaleString()}
            unit={unit}
          />
          <StatCell
            label="Min Order Qty"
            value={productOverview.minOrderQty.toLocaleString()}
            unit={unit}
          />
          <StatCell
            label="Max Order Qty"
            value={productOverview.maxOrderQty.toLocaleString()}
            unit={unit}
          />
        </div>

        {productOverview.description && (
          <p className="text-sm leading-relaxed text-muted-foreground">
            {productOverview.description}
          </p>
        )}
      </div>
    </section>
  );
}

function StatCell({
  label,
  value,
  unit,
  large,
  muted,
}: {
  label: string;
  value: string;
  unit?: string;
  large?: boolean;
  muted?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1.5 px-5 py-4",
        muted ? "bg-muted/40" : "bg-card",
      )}
    >
      <span className="text-[13px] text-muted-foreground">{label}</span>
      <span
        className={cn(
          "truncate font-semibold text-foreground",
          large ? "text-2xl" : "text-xl",
        )}
      >
        {value}
        {unit && (
          <span className="ml-1 text-sm font-medium text-muted-foreground">
            {unit}
          </span>
        )}
      </span>
    </div>
  );
}
