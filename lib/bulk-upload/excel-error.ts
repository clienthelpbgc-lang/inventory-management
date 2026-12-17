// Error values Excel shows in a cell, e.g. when a VLOOKUP finds nothing.
// getCellValue turns them into this text, so without a check a broken
// lookup would import a product named "#N/A".
const EXCEL_ERROR =
  /^#(N\/A|REF!|VALUE!|DIV\/0!|NAME\?|NUM!|NULL!|SPILL!|CALC!|GETTING_DATA)$/i;

export function isExcelError(value: unknown): boolean {
  return typeof value === "string" && EXCEL_ERROR.test(value.trim());
}

export function getExcelErrorMessage(header: string, value: string) {
  return `${header} shows the Excel error ${value.trim()}. Fix the formula or type the value.`;
}
