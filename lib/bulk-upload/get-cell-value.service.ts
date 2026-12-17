import ExcelJS from "exceljs";

// Turns any ExcelJS cell value into plain text. Cells aren't always plain
// strings: partly formatted text is rich text, links can wrap rich text,
// formulas carry a cached result (which may itself be an error), and error
// cells hold e.g. "#N/A". Unknown shapes become "" rather than
// "[object Object]".
function toText(value: unknown): string {
  if (value == null) return "";

  if (value instanceof Date) {
    return Number.isNaN(value.getTime())
      ? ""
      : value.toISOString().slice(0, 10);
  }

  if (typeof value !== "object") return String(value);

  if ("richText" in value && Array.isArray(value.richText)) {
    return value.richText
      .map((part: { text?: unknown }) => toText(part.text))
      .join("");
  }

  if ("text" in value) return toText(value.text);

  if ("result" in value) return toText(value.result);

  if ("error" in value) return toText(value.error);

  return "";
}

export function getCellValue(cell: ExcelJS.Cell): string {
  return toText(cell.value).trim();
}

export function getOptionalCellValue(
  cell: ExcelJS.Cell,
): string | undefined {
  const value = getCellValue(cell);

  return value === "" ? undefined : value;
}
