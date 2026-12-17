import "server-only";

import ExcelJS from "exceljs";

import { ValidationError } from "@/lib/errors";

import { getCellValue } from "./get-cell-value.service";

// Keeps a single import well under Postgres' 65,535 bind-parameter limit for
// one multi-row INSERT, and the preview table a manageable size.
export const MAX_IMPORT_ROWS = 1000;

type ParseExcelSheetOptions<T> = {
  file: File;
  sheetName: string;
  requiredHeaders?: string[];
  mapRow: (
    row: ExcelJS.Row,
    rowNumber: number,
    // Keyed by normalizeHeader(header).
    headers: Record<string, number>,
  ) => T | null;
};

export async function parseExcelSheet<T>({
  file,
  sheetName,
  requiredHeaders,
  mapRow,
}: ParseExcelSheetOptions<T>): Promise<T[]> {
  const workbook = new ExcelJS.Workbook();

  try {
    await workbook.xlsx.load(await file.arrayBuffer());
  } catch (error) {
    throw new ValidationError(
      "Could not read the file. Please upload a valid .xlsx template.",
      error,
    );
  }

  const worksheet = workbook.getWorksheet(sheetName);

  if (!worksheet) {
    throw new ValidationError(
      `Worksheet "${sheetName}" not found. Please use the correct template.`,
    );
  }

  const headerRow = worksheet.getRow(1);

  const headers = getHeaderMap(headerRow);

  for (const header of requiredHeaders ?? []) {
    if (!(normalizeHeader(header) in headers)) {
      throw new ValidationError(
        `Missing required column "${header}". Please use the latest template.`,
      );
    }
  }

  const rows: T[] = [];

  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;

    if (isBlankRow(row)) return;

    if (rows.length >= MAX_IMPORT_ROWS) {
      throw new ValidationError(
        `The file has more than ${MAX_IMPORT_ROWS.toLocaleString("en-US")} rows. Please split it into smaller files.`,
      );
    }

    const parsed = mapRow(row, rowNumber, headers);

    if (parsed) {
      rows.push(parsed);
    }
  });

  return rows;
}

// Rows holding only spaces or formulas that evaluate to "" count as empty.
function isBlankRow(row: ExcelJS.Row) {
  let blank = true;

  row.eachCell((cell) => {
    if (blank && getCellValue(cell) !== "") blank = false;
  });

  return blank;
}

// Headers are compared ignoring case and extra spaces, so "product  name"
// still finds "Product Name". Look columns up with normalizeHeader().
export function normalizeHeader(header: string) {
  return header.trim().replace(/\s+/g, " ").toLowerCase();
}

function getHeaderMap(row: ExcelJS.Row): Record<string, number> {
  const headers: Record<string, number> = {};

  row.eachCell((cell, colNumber) => {
    const value = getCellValue(cell);

    if (!value) return;

    const key = normalizeHeader(value);

    if (headers[key]) {
      throw new ValidationError(`Duplicate header "${value}" found.`);
    }

    headers[key] = colNumber;
  });

  return headers;
}
