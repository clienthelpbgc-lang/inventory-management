import "server-only";

import { db } from "@/db";

import { mapDatabaseError } from "@/lib/errors/map-database-error";

import { productSuppliers } from "../../schemas/product-supplier.schema";
import { products } from "../../schemas/product.schema";
import { ParsedProductRow } from "../../types/parsed-product-row";
import { SupplierMatch } from "./match-product-row-suppliers.service";

const productKey = (name: string, category: string) =>
  `${name.trim().toLowerCase()}::${category.trim().toLowerCase()}`;

export async function createBulkProducts(
  rows: ParsedProductRow[],
  companyId: string,
  supplierMatches: Map<number, SupplierMatch> = new Map(),
) {
  try {
    return await db.transaction(async (tx) => {
      const createdProducts = await tx
        .insert(products)
        .values(
          rows.map((row) => ({
            companyId,
            name: row.name.trim(),
            description: row.description?.trim() || null,
            category: row.category.trim(),
            unit: row.unit.trim(),
            minOrderQty: row.minOrderQty,
            maxOrderQty: row.maxOrderQty,
            reorderQty: row.reorderQty,
            openingStock: row.openingStock,
            currentStock: row.openingStock,
            unitCost:
              row.unitCost !== undefined ? row.unitCost.toFixed(2) : null,
            location: row.location?.trim() || null,
          })),
        )
        .returning();

      // RETURNING order isn't guaranteed, so pair rows with created products
      // by name + category, which duplicate checks keep unique in the file.
      const productIdByKey = new Map(
        createdProducts.map((product) => [
          productKey(product.name, product.category),
          product.id,
        ]),
      );

      const links = rows.flatMap((row) => {
        const match = supplierMatches.get(row.rowNumber);
        const productId = productIdByKey.get(productKey(row.name, row.category));

        return match?.status === "matched" && productId
          ? [{ companyId, productId, supplierId: match.supplier.id }]
          : [];
      });

      if (links.length > 0) {
        await tx.insert(productSuppliers).values(links);
      }

      return createdProducts;
    });
  } catch (error) {
    mapDatabaseError(error);
  }
}
