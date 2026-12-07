import "server-only";

import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/features/product/schemas/product.schema";
import { saleReturns } from "@/features/returns/schemas/sale-return.schema";
import { BusinessRuleError } from "@/lib/errors/business-rule-error";
import { NotFoundError } from "@/lib/errors/not-found-error";
import { sales } from "../schemas/sales.schema";
import { saleItems } from "../schemas/sales-item.schema";

export async function deleteSale(saleId: string, companyId: string) {
  return db.transaction(async (tx) => {
    const sale = await tx.query.sales.findFirst({
      where: and(eq(sales.id, saleId), eq(sales.companyId, companyId)),

      columns: {
        id: true,
        saleNumber: true,
      },
    });

    if (!sale) {
      throw new NotFoundError("Sale not found");
    }

    // Returns reference this sale (and its items), so deleting it would fail
    // on the foreign keys — and re-adding the full sold quantity would also
    // double-count stock that approved returns already put back.
    const existingReturn = await tx.query.saleReturns.findFirst({
      where: eq(saleReturns.saleId, saleId),

      columns: {
        returnNumber: true,
      },
    });

    if (existingReturn) {
      throw new BusinessRuleError(
        `Cannot delete ${sale.saleNumber} — it has return ${existingReturn.returnNumber} recorded against it.`,
      );
    }

    const items = await tx.query.saleItems.findMany({
      where: eq(saleItems.saleId, saleId),

      columns: {
        productId: true,
        quantity: true,
      },
    });

    for (const item of items) {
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

    await tx.delete(saleItems).where(eq(saleItems.saleId, saleId));

    await tx.delete(sales).where(eq(sales.id, saleId));

    return {
      success: true,
      saleId,
      saleNumber: sale.saleNumber,
    };
  });
}
