import { and, count, desc, eq, gte, lte } from "drizzle-orm";

import { db } from "@/db";
import { saleItems, sales } from "@/db/schema";

import {
  toPaginated,
  type DateRangeParams,
  type PageParams,
} from "./pagination";

export async function getProductSaleHistory(
  productId: string,
  companyId: string,
  { page, pageSize }: PageParams,
  { startDate, endDate }: DateRangeParams = {},
) {
  const where = and(
    eq(saleItems.productId, productId),
    eq(sales.companyId, companyId),
    startDate ? gte(sales.saleDate, startDate) : undefined,
    endDate ? lte(sales.saleDate, endDate) : undefined,
  );

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        saleQty: saleItems.quantity,
        sellingPrice: saleItems.sellingPrice,
        saleNumber: sales.saleNumber,
        soldTo: sales.soldTo,
        saleDate: sales.saleDate,
        workOrderNumber: sales.workOrderNumber,
        challanNumber: sales.challanNumber,
        invoiceNumber: sales.invoiceNumber,
      })
      .from(saleItems)
      .innerJoin(sales, eq(saleItems.saleId, sales.id))
      .where(where)
      // Tiebreakers keep the order stable across pages for same-day rows.
      .orderBy(desc(sales.saleDate), desc(sales.createdAt), desc(saleItems.id))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db
      .select({ total: count() })
      .from(saleItems)
      .innerJoin(sales, eq(saleItems.saleId, sales.id))
      .where(where),
  ]);

  return toPaginated(rows, total, { page, pageSize });
}
