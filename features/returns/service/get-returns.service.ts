import "server-only";

import { asc, count, desc, eq } from "drizzle-orm";

import { db } from "@/db";
import { DEFAULT_PAGE, DEFAULT_PAGE_SIZE } from "@/lib/pagination";

import { sales } from "@/features/sales/schemas/sales.schema";

import { saleReturns } from "../schemas/sale-return.schema";
import { GetSaleReturnsParams } from "../types/return.type";
import { buildSaleReturnWhereClause } from "./build-return-filters.service";

export async function getSaleReturns(
  companyId: string,
  {
    page = DEFAULT_PAGE,
    status,
    returnType,
    startDate,
    endDate,
    search,
    sortOrder = "desc",
  }: GetSaleReturnsParams = {},
) {
  const whereClause = buildSaleReturnWhereClause(companyId, {
    status,
    returnType,
    startDate,
    endDate,
    search,
  });

  const data = await db
    .select({
      id: saleReturns.id,
      returnNumber: saleReturns.returnNumber,
      returnDate: saleReturns.returnDate,
      status: saleReturns.status,
      totalItems: saleReturns.totalItems,
      totalReturnedQty: saleReturns.totalReturnedQty,
      createdAt: saleReturns.createdAt,
      returnType: saleReturns.returnType,
      returnedBy: saleReturns.returnedBy,
      saleId: saleReturns.saleId,
      saleNumber: sales.saleNumber,
      soldTo: sales.soldTo,
    })
    .from(saleReturns)
    .leftJoin(sales, eq(sales.id, saleReturns.saleId))
    .where(whereClause)
    .orderBy(
      sortOrder === "asc" ? asc(saleReturns.createdAt) : desc(saleReturns.createdAt),
    )
    .limit(DEFAULT_PAGE_SIZE)
    .offset((page - 1) * DEFAULT_PAGE_SIZE);

  const [{ total }] = await db
    .select({
      total: count(),
    })
    .from(saleReturns)
    .where(whereClause);

  return {
    data,
    total,
    page,
    totalPages: Math.ceil(total / DEFAULT_PAGE_SIZE),
  };
}
