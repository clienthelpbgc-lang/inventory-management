import "server-only";

import { eq } from "drizzle-orm";

import { db } from "@/db";

import { suppliers } from "../../schemas/supplier.schema";
import { ParsedSupplierRow } from "../../types/parsed-supplier-row";
import {
  SUPPLIER_ROW_STATIC_MESSAGES,
  SupplierRowValidationError,
} from "./supplier-validation-error";
import { SupplierRowError } from "./validate-supplier-rows.service";

// Case and extra spaces are ignored, matching how product import looks
// suppliers up: "Acme  Traders" and "acme traders" are the same supplier.
const normalize = (value: string) =>
  value.trim().replace(/\s+/g, " ").toLowerCase();

export async function checkDuplicateSupplierRows(
  rows: ParsedSupplierRow[],
  companyId: string,
): Promise<SupplierRowError[]> {
  const errors: SupplierRowError[] = [];
  const seenInFile = new Set<string>();
  const uniqueRows: ParsedSupplierRow[] = [];

  for (const row of rows) {
    const key = normalize(row.companyName);

    if (seenInFile.has(key)) {
      errors.push({
        rowNumber: row.rowNumber,
        field: "companyName",
        error: SupplierRowValidationError.DUPLICATE_IN_FILE,
        message:
          SUPPLIER_ROW_STATIC_MESSAGES[
            SupplierRowValidationError.DUPLICATE_IN_FILE
          ],
      });
      continue;
    }

    seenInFile.add(key);
    uniqueRows.push(row);
  }

  if (uniqueRows.length === 0) {
    return errors;
  }

  const existingSuppliers = await db
    .select({ companyName: suppliers.companyName })
    .from(suppliers)
    .where(eq(suppliers.companyId, companyId));

  const existingKeys = new Set(
    existingSuppliers.map((supplier) => normalize(supplier.companyName)),
  );

  for (const row of uniqueRows) {
    if (existingKeys.has(normalize(row.companyName))) {
      errors.push({
        rowNumber: row.rowNumber,
        field: "companyName",
        error: SupplierRowValidationError.DUPLICATE_EXISTING_SUPPLIER,
        message:
          SUPPLIER_ROW_STATIC_MESSAGES[
            SupplierRowValidationError.DUPLICATE_EXISTING_SUPPLIER
          ],
      });
    }
  }

  return errors.sort((a, b) => a.rowNumber - b.rowNumber);
}
