import { and, count, desc, eq, gte, lte } from "drizzle-orm";

import { db } from "@/db";
import { saleReturnItems, saleReturns, sales } from "@/db/schema";

import {
  toPaginated,
  type DateRangeParams,
  type PageParams,
} from "./pagination";

export async function getProductReturnHistory(
  productId: string,
  companyId: string,
  { page, pageSize }: PageParams,
  { startDate, endDate }: DateRangeParams = {},
) {
  const where = and(
    eq(saleReturnItems.productId, productId),
    eq(saleReturns.companyId, companyId),
    startDate ? gte(saleReturns.returnDate, startDate) : undefined,
    endDate ? lte(saleReturns.returnDate, endDate) : undefined,
  );

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        returnQty: saleReturnItems.quantity,
        returnNumber: saleReturns.returnNumber,
        returnType: saleReturns.returnType,
        returnDate: saleReturns.returnDate,
        status: saleReturns.status,
        reason: saleReturns.reason,
        directReturnedBy: saleReturns.returnedBy,
        saleNumber: sales.saleNumber,
        soldTo: sales.soldTo,
      })
      .from(saleReturnItems)
      .innerJoin(saleReturns, eq(saleReturnItems.saleReturnId, saleReturns.id))
      .leftJoin(sales, eq(saleReturns.saleId, sales.id))
      .where(where)
      // Tiebreakers keep the order stable across pages for same-day rows.
      .orderBy(
        desc(saleReturns.returnDate),
        desc(saleReturns.createdAt),
        desc(saleReturnItems.id),
      )
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db
      .select({ total: count() })
      .from(saleReturnItems)
      .innerJoin(saleReturns, eq(saleReturnItems.saleReturnId, saleReturns.id))
      .where(where),
  ]);

  const data = rows.map(({ directReturnedBy, soldTo, ...row }) => ({
    ...row,
    returnQty: Number(row.returnQty),
    saleNumber: row.saleNumber ?? undefined,
    reason: row.reason ?? undefined,
    returnedBy: directReturnedBy ?? soldTo ?? undefined,
  }));

  return toPaginated(data, total, { page, pageSize });
}
