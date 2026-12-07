import { and, desc, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { purchaseItems, purchases } from "@/db/schema";

export async function getProductPurchaseMetrics(
  productId: string,
  companyId: string,
) {
  const [[metrics], [latestPurchase]] = await Promise.all([
    db
      .select({
        totalPurchasedQty: sql<number>`coalesce(sum(${purchaseItems.quantity}), 0)`,

        totalPurchaseValue: sql<number>`coalesce(sum(${purchaseItems.lineTotal}), 0)`,

        averagePurchasePrice: sql<number>`coalesce(avg(${purchaseItems.purchasePrice}), 0)`,
      })
      .from(purchaseItems)
      .innerJoin(purchases, eq(purchaseItems.purchaseId, purchases.id))
      .where(
        and(
          eq(purchaseItems.productId, productId),
          eq(purchases.companyId, companyId),
        ),
      ),
    db
      .select({
        purchasePrice: purchaseItems.purchasePrice,
        purchaseDate: purchases.purchaseDate,
      })
      .from(purchaseItems)
      .innerJoin(purchases, eq(purchaseItems.purchaseId, purchases.id))
      .where(
        and(
          eq(purchaseItems.productId, productId),
          eq(purchases.companyId, companyId),
        ),
      )
      .orderBy(desc(purchases.purchaseDate))
      .limit(1),
  ]);

  return {
    totalPurchasedQty: Number(metrics.totalPurchasedQty),
    totalPurchaseValue: Number(metrics.totalPurchaseValue),
    averagePurchasePrice: Number(metrics.averagePurchasePrice),
    latestPurchasePrice: latestPurchase?.purchasePrice
      ? Number(latestPurchase.purchasePrice)
      : undefined,
    lastPurchaseDate: latestPurchase?.purchaseDate,
  };
}
