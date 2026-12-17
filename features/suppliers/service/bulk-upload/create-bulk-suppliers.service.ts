import "server-only";

import { db } from "@/db";

import { mapDatabaseError } from "@/lib/errors/map-database-error";

import { suppliers } from "../../schemas/supplier.schema";
import { ParsedSupplierRow } from "../../types/parsed-supplier-row";

const toNullable = (value?: string) => value?.trim() || null;

export async function createBulkSuppliers(
  rows: ParsedSupplierRow[],
  companyId: string,
) {
  try {
    return await db.transaction(async (tx) => {
      return tx
        .insert(suppliers)
        .values(
          rows.map((row) => ({
            companyId,
            companyName: row.companyName.trim(),
            contactPersonName: toNullable(row.contactPersonName),
            email: toNullable(row.email),
            phone: toNullable(row.phone),
            address: toNullable(row.address),
            description: toNullable(row.description),
            gst: toNullable(row.gst),
            estimatedDeliveryPeriod: row.estimatedDeliveryPeriod ?? null,
            paymentTerm: toNullable(row.paymentTerm),
          })),
        )
        .returning();
    });
  } catch (error) {
    mapDatabaseError(error);
  }
}
