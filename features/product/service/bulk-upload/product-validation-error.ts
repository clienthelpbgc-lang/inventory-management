import {
  ProductImportField,
  ProductImportNumberField,
  ProductImportTextField,
} from "./product-import-fields";

export enum ProductRowValidationError {
  REQUIRED = "REQUIRED",
  INVALID_NUMBER = "INVALID_NUMBER",
  TOO_LONG = "TOO_LONG",
  EXCEL_ERROR = "EXCEL_ERROR",
  MAX_LESS_THAN_MIN = "MAX_LESS_THAN_MIN",

  DUPLICATE_IN_FILE = "DUPLICATE_IN_FILE",
  DUPLICATE_EXISTING_PRODUCT = "DUPLICATE_EXISTING_PRODUCT",
}

// Messages that don't depend on which field triggered them.
export const PRODUCT_ROW_STATIC_MESSAGES: Record<
  | ProductRowValidationError.MAX_LESS_THAN_MIN
  | ProductRowValidationError.DUPLICATE_IN_FILE
  | ProductRowValidationError.DUPLICATE_EXISTING_PRODUCT,
  string
> = {
  [ProductRowValidationError.MAX_LESS_THAN_MIN]:
    "Max Order Qty cannot be less than Min Order Qty.",

  [ProductRowValidationError.DUPLICATE_IN_FILE]:
    "Duplicate product name and category within the uploaded file.",

  [ProductRowValidationError.DUPLICATE_EXISTING_PRODUCT]:
    "A product with this name and category already exists.",
};

export function getRequiredFieldMessage(field: ProductImportField): string {
  return `${field.header} is required.`;
}

export function getTooLongMessage(
  field: ProductImportTextField & { maxLength: number },
): string {
  return `${field.header} cannot exceed ${field.maxLength.toLocaleString("en-US")} characters.`;
}

// What is wrong with one specific value, for the preview table. The
// Instructions sheet uses getInvalidNumberMessage for the full rule instead.
export function getNumberProblemMessage(
  field: ProductImportNumberField,
  value: number,
): string {
  if (!Number.isFinite(value)) return `${field.header} must be a number.`;

  if (field.integer && !Number.isInteger(value)) {
    return `${field.header} must be a whole number.`;
  }

  if (field.min !== undefined && value < field.min) {
    return field.min === 0
      ? `${field.header} cannot be negative.`
      : `${field.header} cannot be less than ${field.min.toLocaleString("en-US")}.`;
  }

  return `${field.header} cannot be more than ${(field.max ?? value).toLocaleString("en-US")}.`;
}

export function getInvalidNumberMessage(
  field: ProductImportNumberField,
): string {
  const kind = field.integer ? "a whole number" : "a number";
  const constraints = [
    field.min !== undefined &&
      `greater than or equal to ${field.min.toLocaleString("en-US")}`,
    field.max !== undefined &&
      `at most ${field.max.toLocaleString("en-US")}`,
  ].filter(Boolean);
  const constraint =
    constraints.length > 0 ? ` ${constraints.join(" and ")}` : "";

  return `${field.header} must be ${kind}${constraint}.`;
}
