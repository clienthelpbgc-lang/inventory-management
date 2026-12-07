import "server-only";
import { roundQty } from "@/lib/quantity";

import { and, eq, inArray, sql } from "drizzle-orm";

import { db } from "@/db";

import { products } from "@/features/product/schemas/product.schema";
import { sales } from "@/features/sales/schemas/sales.schema";
import { saleItems } from "@/features/sales/schemas/sales-item.schema";

import { NotFoundError } from "@/lib/errors/not-found-error";
import { ValidationError } from "@/lib/errors/validation-error";
import { BusinessRuleError } from "@/lib/errors/business-rule-error";
import { mapDatabaseError } from "@/lib/errors/map-database-error";

import { generateReturnNumber } from "./generate-return-number.service";

import { saleReturns } from "../schemas/sale-return.schema";
import { saleReturnItems } from "../schemas/sale-return-item.schema";
import {
  SALE_RETURN_STATUS,
  SALE_RETURN_TYPE,
} from "../constants/sale-return-status";

import {
  CreateAgainstSaleReturnFormType,
  CreateDirectReturnFormType,
  CreateSaleReturnFormType,
  CreateSaleReturnType,
  SaleReturnItemType,
} from "../types/return.type";

export async function createSaleReturn(
  data: CreateSaleReturnFormType,
  companyId: string,
  userId: string,
) {
  try {
    if (data.returnType === SALE_RETURN_TYPE.DIRECT) {
      return await createDirectReturn(data, companyId, userId);
    }

    return await createAgainstSaleReturn(data, companyId, userId);
  } catch (error) {
    if (
      error instanceof NotFoundError ||
      error instanceof ValidationError ||
      error instanceof BusinessRuleError
    ) {
      throw error;
    }

    throw mapDatabaseError(error);
  }
}

/**
 * A return with no outgoing record behind it. There is nothing to approve it
 * against, so it is recorded as approved and the stock goes back in at once.
 */
async function createDirectReturn(
  data: CreateDirectReturnFormType,
  companyId: string,
  userId: string,
) {
  return db.transaction(async (tx) => {
    const productIds = data.items.map((item) => item.productId);

    const companyProducts = await tx.query.products.findMany({
      where: and(
        eq(products.companyId, companyId),
        inArray(products.id, productIds),
      ),

      columns: {
        id: true,
      },
    });

    if (companyProducts.length !== new Set(productIds).size) {
      throw new ValidationError("One or more products were not found.");
    }

    const returnNumber = await generateReturnNumber(tx, companyId);

    const totalReturnedQty = roundQty(
      data.items.reduce((sum, item) => sum + item.quantity, 0),
    );

    const now = new Date();

    const saleReturnData: CreateSaleReturnType = {
      companyId,
      returnType: SALE_RETURN_TYPE.DIRECT,
      saleId: null,
      returnedBy: data.returnedBy?.trim() || null,
      returnNumber,
      returnDate: data.returnDate,
      reason: data.reason?.trim() || null,
      totalItems: data.items.length,
      totalReturnedQty,
      createdByUserId: userId,
      status: SALE_RETURN_STATUS.APPROVED,
      approvedByUserId: userId,
      approvedAt: now,
    };

    const [saleReturn] = await tx
      .insert(saleReturns)
      .values(saleReturnData)
      .returning();

    const saleReturnItemValues: SaleReturnItemType[] = data.items.map(
      (item) => ({
        saleReturnId: saleReturn.id,
        saleItemId: null,
        productId: item.productId,
        quantity: item.quantity,
      }),
    );

    await tx.insert(saleReturnItems).values(saleReturnItemValues);

    for (const item of data.items) {
      await tx
        .update(products)
        .set({
          currentStock: sql`${products.currentStock} + ${item.quantity}`,
        })
        .where(
          and(
            eq(products.id, item.productId),
            eq(products.companyId, companyId),
          ),
        );
    }

    return saleReturn;
  });
}

async function createAgainstSaleReturn(
  data: CreateAgainstSaleReturnFormType,
  companyId: string,
  userId: string,
) {
  return db.transaction(async (tx) => {
    const sale = await tx.query.sales.findFirst({
      where: and(eq(sales.id, data.saleId), eq(sales.companyId, companyId)),

      columns: {
        id: true,
      },
    });

    if (!sale) {
      throw new NotFoundError("Sale not found");
    }

    const saleItemIds = data.items.map((item) => item.saleItemId);

    const existingSaleItems = await tx.query.saleItems.findMany({
      where: and(
        eq(saleItems.saleId, data.saleId),
        inArray(saleItems.id, saleItemIds),
      ),

      columns: {
        id: true,
        productId: true,
        quantity: true,
        returnedQty: true,
      },
    });

    const saleItemById = new Map(
      existingSaleItems.map((item) => [item.id, item]),
    );

    const pendingQtyRows = await tx
      .select({
        saleItemId: saleReturnItems.saleItemId,
        pendingQty: sql<number>`SUM(${saleReturnItems.quantity})`,
      })
      .from(saleReturnItems)
      .innerJoin(
        saleReturns,
        eq(saleReturnItems.saleReturnId, saleReturns.id),
      )
      .where(
        and(
          eq(saleReturns.status, SALE_RETURN_STATUS.PENDING_APPROVAL),
          inArray(saleReturnItems.saleItemId, saleItemIds),
        ),
      )
      .groupBy(saleReturnItems.saleItemId);

    const pendingQtyBySaleItemId = new Map(
      pendingQtyRows.map((row) => [row.saleItemId, Number(row.pendingQty)]),
    );

    for (const item of data.items) {
      const saleItem = saleItemById.get(item.saleItemId);

      if (!saleItem) {
        throw new ValidationError(
          "One or more items do not belong to this sale.",
        );
      }

      if (saleItem.productId !== item.productId) {
        throw new ValidationError("Product does not match the sale item.");
      }

      const alreadyPending = pendingQtyBySaleItemId.get(item.saleItemId) ?? 0;

      const returnableQty = roundQty(
        saleItem.quantity - saleItem.returnedQty - alreadyPending,
      );

      if (item.quantity > returnableQty) {
        throw new BusinessRuleError(
          `Cannot return ${item.quantity} unit(s) — only ${Math.max(returnableQty, 0)} unit(s) are eligible for return.`,
        );
      }
    }

    const returnNumber = await generateReturnNumber(tx, companyId);

    const totalReturnedQty = data.items.reduce(
      (sum, item) => sum + item.quantity,
      0,
    );

    const saleReturnData: CreateSaleReturnType = {
      companyId,
      returnType: SALE_RETURN_TYPE.AGAINST_SALE,
      saleId: data.saleId,
      returnedBy: null,
      returnNumber,
      returnDate: data.returnDate,
      reason: data.reason?.trim() || null,
      totalItems: data.items.length,
      totalReturnedQty,
      createdByUserId: userId,
    };

    const [saleReturn] = await tx
      .insert(saleReturns)
      .values(saleReturnData)
      .returning();

    const saleReturnItemValues: SaleReturnItemType[] = data.items.map(
      (item) => ({
        saleReturnId: saleReturn.id,
        saleItemId: item.saleItemId,
        productId: item.productId,
        quantity: item.quantity,
      }),
    );

    await tx.insert(saleReturnItems).values(saleReturnItemValues);

    return saleReturn;
  });
}
