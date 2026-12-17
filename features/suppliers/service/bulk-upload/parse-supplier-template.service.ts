import "server-only";

import { getOptionalCellValue } from "@/lib/bulk-upload/get-cell-value.service";
import { parseNumberCell } from "@/lib/bulk-upload/parse-number-cell";
import {
  normalizeHeader,
  parseExcelSheet,
} from "@/lib/bulk-upload/parse-template.service";

import { ParsedSupplierRow } from "../../types/parsed-supplier-row";
import {
  SUPPLIER_IMPORT_FIELDS,
  SUPPLIER_IMPORT_SHEET_NAME,
} from "./supplier-import-fields";

const requiredHeaders = SUPPLIER_IMPORT_FIELDS.filter(
  (field) => field.required,
).map((field) => field.header);

export async function parseSupplierTemplate(file: File) {
  return parseExcelSheet<ParsedSupplierRow>({
    file,
    sheetName: SUPPLIER_IMPORT_SHEET_NAME,
    requiredHeaders,
    mapRow: (row, rowNumber, headers) => {
      const parsed: Record<string, unknown> = { rowNumber };

      for (const field of SUPPLIER_IMPORT_FIELDS) {
        const colNumber = headers[normalizeHeader(field.header)];
        const cell = colNumber ? row.getCell(colNumber) : undefined;
        const raw = cell ? getOptionalCellValue(cell) : undefined;

        if (field.type === "number") {
          parsed[field.key] = parseNumberCell(raw);
        } else if (field.key === "gst") {
          parsed[field.key] = raw?.toUpperCase();
        } else {
          parsed[field.key] = field.required ? (raw ?? "") : raw;
        }
      }

      return parsed as unknown as ParsedSupplierRow;
    },
  });
}
