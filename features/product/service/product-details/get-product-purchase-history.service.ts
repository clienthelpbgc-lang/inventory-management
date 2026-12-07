import { and, count, desc, eq, gte, lte } from "drizzle-orm";

import { db } from "@/db";
import { purchaseItems, purchases, suppliers } from "@/db/schema";

import {
  toPaginated,
  type DateRangeParams,
  type PageParams,
} from "./pagination";

export async function getProductPurchaseHistory(
  productId: string,
  companyId: string,
  { page, pageSize }: PageParams,
  { startDate, endDate }: DateRangeParams = {},
) {
  const where = and(
    eq(purchaseItems.productId, productId),
    eq(purchases.companyId, companyId),
    startDate ? gte(purchases.purchaseDate, startDate) : undefined,
    endDate ? lte(purchases.purchaseDate, endDate) : undefined,
  );

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        purchaseQty: purchaseItems.quantity,
        purchasePrice: purchaseItems.purchasePrice,
        purchaseNumber: purchases.purchaseNumber,
        purchaseDate: purchases.purchaseDate,
        challanNumber: purchases.challanNumber,
        invoiceNumber: purchases.invoiceNumber,
        supplier: {
          id: suppliers.id,
          supplierName: suppliers.companyName,
        },
      })
      .from(purchaseItems)
      .innerJoin(purchases, eq(purchaseItems.purchaseId, purchases.id))
      .innerJoin(suppliers, eq(purchases.supplierId, suppliers.id))
      .where(where)
      // Tiebreakers keep the order stable across pages for same-day rows.
      .orderBy(
        desc(purchases.purchaseDate),
        desc(purchases.createdAt),
        desc(purchaseItems.id),
      )
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db
      .select({ total: count() })
      .from(purchaseItems)
      .innerJoin(purchases, eq(purchaseItems.purchaseId, purchases.id))
      .where(where),
  ]);

  return toPaginated(rows, total, { page, pageSize });
}
