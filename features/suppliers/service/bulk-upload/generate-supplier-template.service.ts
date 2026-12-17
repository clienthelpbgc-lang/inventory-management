import "server-only";

import ExcelJS from "exceljs";

import {
  SUPPLIER_IMPORT_FIELDS,
  SUPPLIER_IMPORT_SHEET_NAME,
} from "./supplier-import-fields";

export async function generateSupplierTemplate() {
  const workbook = new ExcelJS.Workbook();

  workbook.creator = "InventoryEdge";
  workbook.created = new Date();

  createSupplierImportSheet(workbook);
  createInstructionsSheet(workbook);

  return workbook.xlsx.writeBuffer();
}

function createSupplierImportSheet(workbook: ExcelJS.Workbook) {
  const sheet = workbook.addWorksheet(SUPPLIER_IMPORT_SHEET_NAME);

  sheet.columns = SUPPLIER_IMPORT_FIELDS.map((field) => ({
    header: field.header,
    key: field.key,
    width: field.width,
    // Text format keeps leading zeros / "+91" in phone and GST cells.
    style: field.type === "text" ? { numFmt: "@" } : undefined,
  }));

  sheet.getRow(1).font = { bold: true };
  sheet.views = [{ state: "frozen", ySplit: 1 }];
}

function createInstructionsSheet(workbook: ExcelJS.Workbook) {
  const sheet = workbook.addWorksheet("Instructions");

  sheet.columns = [{ width: 120 }];

  const columnRows = (required: boolean) =>
    SUPPLIER_IMPORT_FIELDS.filter((field) => field.required === required).map(
      (field) => [`• ${field.header}`],
    );

  const ruleRows = SUPPLIER_IMPORT_FIELDS.filter((field) => field.rule).map(
    (field) => [`• ${field.header}: ${field.rule}`],
  );

  sheet.addRows([
    ["Supplier Import Instructions"],
    [],
    ["Required Columns"],
    ...columnRows(true),
    [],
    ["Optional Columns"],
    ...columnRows(false),
    [],
    ["Rules"],
    ["• Do not rename or remove column headers."],
    ["• If any row has an error, no suppliers are imported."],
    ...ruleRows,
  ]);

  sheet.getCell("A1").font = { bold: true, size: 16 };
}
