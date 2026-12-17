import "server-only";

import { eq } from "drizzle-orm";

import { db } from "@/db";
import { suppliers } from "@/db/schema";

import { ParsedProductRow } from "../../types/parsed-product-row";

export type MatchedSupplier = {
  id: string;
  companyName: string;
};

export type SupplierMatch =
  | { status: "matched"; supplier: MatchedSupplier }
  | { status: "not_found" }
  // Supplier names are unique per company only case-sensitively, so "Acme"
  // and "ACME" can both exist: without an exact match we can't pick one.
  | { status: "ambiguous" }
  // The name only matches inactive suppliers, which are never linked.
  | { status: "inactive" };

const normalize = (value: string) =>
  value.trim().replace(/\s+/g, " ").toLowerCase();

// Matches each row's Supplier cell against the company's existing suppliers
// by company name. One supplier per product: the cell is a single name. An
// exact (trimmed) match wins; otherwise case and extra spaces are ignored.
// Only active suppliers are matched; a name found only among inactive ones is
// reported as "inactive". Rows with an empty Supplier cell are absent from
// the result. Only "matched" rows get linked; the rest are imported without
// a supplier.
export async function matchProductRowSuppliers(
  rows: ParsedProductRow[],
  companyId: string,
): Promise<Map<number, SupplierMatch>> {
  const matches = new Map<number, SupplierMatch>();

  if (!rows.some((row) => row.supplier?.trim())) {
    return matches;
  }

  const existingSuppliers = await db
    .select({
      id: suppliers.id,
      companyName: suppliers.companyName,
      isActive: suppliers.isActive,
    })
    .from(suppliers)
    .where(eq(suppliers.companyId, companyId));

  const byExactName = new Map<string, MatchedSupplier>();
  const byNormalizedName = new Map<string, MatchedSupplier[]>();
  const inactiveNames = new Set<string>();

  for (const { isActive, ...supplier } of existingSuppliers) {
    if (!isActive) {
      inactiveNames.add(normalize(supplier.companyName));
      continue;
    }

    byExactName.set(supplier.companyName.trim(), supplier);

    const key = normalize(supplier.companyName);
    byNormalizedName.set(key, [...(byNormalizedName.get(key) ?? []), supplier]);
  }

  for (const row of rows) {
    const name = row.supplier?.trim();

    if (!name) continue;

    const exact = byExactName.get(name);
    const candidates = byNormalizedName.get(normalize(name)) ?? [];

    if (exact) {
      matches.set(row.rowNumber, { status: "matched", supplier: exact });
    } else if (candidates.length === 1) {
      matches.set(row.rowNumber, {
        status: "matched",
        supplier: candidates[0],
      });
    } else {
      matches.set(row.rowNumber, {
        status:
          candidates.length > 1
            ? "ambiguous"
            : inactiveNames.has(normalize(name))
              ? "inactive"
              : "not_found",
      });
    }
  }

  return matches;
}
