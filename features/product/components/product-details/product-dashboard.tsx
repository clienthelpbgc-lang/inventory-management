"use client";

import Link from "next/link";
import { ChevronRight, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/providers/use-auth.provider";
import { can } from "@/features/auth/constants/permissions";
import { ProductHeader } from "./product-header";
import { MetricsOverview } from "./metrics-overview";
import { HistoryTables } from "./history-tables";
import type { ProductDashboard } from "../../types/product-details.type";

interface ProductDashboardProps {
  product: ProductDashboard;
}

export function ProductDashboardMain({ product }: ProductDashboardProps) {
  const { user } = useAuth();
  const canUpdate = can(user?.role, "product:update");

  return (
    <div>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav
            aria-label="Breadcrumb"
            className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground"
          >
            <Link href="/inventory" className="hover:text-foreground">
              Inventory
            </Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="truncate font-medium text-foreground">
              {product.productOverview.name}
            </span>
          </nav>

          {canUpdate && (
            <Button asChild variant="outline" className="gap-2">
              <Link
                href={`/inventory/update/${product.id}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
                Edit product
              </Link>
            </Button>
          )}
        </div>

        <ProductHeader product={product} />

        <MetricsOverview
          metrics={product.metrics}
          summary={product.historySummary}
          unit={product.productOverview.unit}
        />

        <HistoryTables
          productId={product.id}
          productName={product.productOverview.name}
          summary={product.historySummary}
          suppliers={product.suppliers}
        />
      </div>
    </div>
  );
}
