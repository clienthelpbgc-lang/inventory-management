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

// One supplier name found in a row's Supplier cell, with its match.
export type SupplierNameMatch = {
  name: string;
  match: SupplierMatch;
};

// Characters that separate supplier names in one cell: , / | & ; + and line
// breaks/tabs. The words "and" / "or" between spaces count too.
const SEPARATOR_PATTERN = /(\s*[,/|&;+\\\n\r\t]+\s*|\s+(?:and|or)\s+)/i;

const normalize = (value: string) =>
  value.trim().replace(/\s+/g, " ").toLowerCase();

// Splits a cell into name pieces and the separators between them, so pieces
// can be rejoined with their original separators.
function tokenize(cell: string): { parts: string[]; separators: string[] } {
  const tokens = cell.split(new RegExp(SEPARATOR_PATTERN.source, "gi"));
  const parts: string[] = [];
  const separators: string[] = [];

  for (let i = 0; i < tokens.length; i += 2) {
    const part = tokens[i].trim();
    const separator = tokens[i + 1];

    if (part) {
      parts.push(part);
      separators.push(separator ?? "");
    } else if (separator && separators.length > 0) {
      separators[separators.length - 1] += separator;
    }
  }

  return { parts, separators };
}

// Matches each row's Supplier cell against the company's existing suppliers
// by company name. A cell may list several suppliers separated by , / | & ;
// + "and" etc. Because a supplier's own name can contain one of those
// characters ("Johnson & Sons"), the longest run of pieces that forms a known
// supplier name is taken first; pieces that match nothing become separate
// names. An exact (trimmed) match wins; otherwise case and extra spaces are
// ignored. Only active suppliers are matched; a name found only among
// inactive ones is reported as "inactive". Rows with an empty Supplier cell
// are absent from the result. Only "matched" names get linked; a product
// whose names all fail to match is imported without a supplier.
export async function matchProductRowSuppliers(
  rows: ParsedProductRow[],
  companyId: string,
): Promise<Map<number, SupplierNameMatch[]>> {
  const matches = new Map<number, SupplierNameMatch[]>();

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

  const isKnownName = (name: string) =>
    byExactName.has(name) ||
    byNormalizedName.has(normalize(name)) ||
    inactiveNames.has(normalize(name));

  const matchName = (name: string): SupplierMatch => {
    const exact = byExactName.get(name);
    const candidates = byNormalizedName.get(normalize(name)) ?? [];

    if (exact) return { status: "matched", supplier: exact };
    if (candidates.length === 1) {
      return { status: "matched", supplier: candidates[0] };
    }
    if (candidates.length > 1) return { status: "ambiguous" };
    return inactiveNames.has(normalize(name))
      ? { status: "inactive" }
      : { status: "not_found" };
  };

  for (const row of rows) {
    const cell = row.supplier?.trim();

    if (!cell) continue;

    const { parts, separators } = tokenize(cell);
    const names: string[] = [];

    for (let start = 0; start < parts.length; ) {
      let end = start;
      let name = parts[start];

      // Find the longest run of pieces, rejoined as written, that is a
      // known supplier name.
      for (let candidateEnd = parts.length - 1; candidateEnd > start; candidateEnd--) {
        let joined = parts[start];
        for (let i = start + 1; i <= candidateEnd; i++) {
          joined += separators[i - 1] + parts[i];
        }

        if (isKnownName(joined)) {
          end = candidateEnd;
          name = joined;
          break;
        }
      }

      names.push(name);
      start = end + 1;
    }

    // The same supplier may be listed twice; keep each name once.
    const seen = new Set<string>();
    const rowMatches = names
      .filter((name) => {
        const key = normalize(name);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map((name) => ({ name, match: matchName(name) }));

    if (rowMatches.length > 0) {
      matches.set(row.rowNumber, rowMatches);
    }
  }

  return matches;
}
