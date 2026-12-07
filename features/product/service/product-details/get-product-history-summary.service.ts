import { and, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import {
  purchaseItems,
  purchases,
  saleItems,
  saleReturnItems,
  saleReturns,
  sales,
} from "@/db/schema";
import { SALE_RETURN_STATUS } from "@/features/returns/constants/sale-return-status";

/**
 * Cheap aggregate counts so the history section headers can show totals
 * without loading the full history rows (those are fetched lazily).
 */
export async function getProductHistorySummary(
  productId: string,
  companyId: string,
) {
  const [[purchase], [sale], [returns]] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)` })
      .from(purchaseItems)
      .innerJoin(purchases, eq(purchaseItems.purchaseId, purchases.id))
      .where(
        and(
          eq(purchaseItems.productId, productId),
          eq(purchases.companyId, companyId),
        ),
      ),
    db
      .select({ count: sql<number>`count(*)` })
      .from(saleItems)
      .innerJoin(sales, eq(saleItems.saleId, sales.id))
      .where(
        and(eq(saleItems.productId, productId), eq(sales.companyId, companyId)),
      ),
    db
      .select({
        count: sql<number>`count(*)`,
        approvedQty: sql<number>`coalesce(sum(${saleReturnItems.quantity}) filter (where ${saleReturns.status} = ${SALE_RETURN_STATUS.APPROVED}), 0)`,
      })
      .from(saleReturnItems)
      .innerJoin(saleReturns, eq(saleReturnItems.saleReturnId, saleReturns.id))
      .where(
        and(
          eq(saleReturnItems.productId, productId),
          eq(saleReturns.companyId, companyId),
        ),
      ),
  ]);

  return {
    purchaseCount: Number(purchase?.count ?? 0),
    saleCount: Number(sale?.count ?? 0),
    returnCount: Number(returns?.count ?? 0),
    approvedReturnQty: Number(returns?.approvedQty ?? 0),
  };
}
