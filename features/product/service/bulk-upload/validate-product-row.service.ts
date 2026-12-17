import {
  getExcelErrorMessage,
  isExcelError,
} from "@/lib/bulk-upload/excel-error";
import { RowValidationResult } from "@/lib/bulk-upload/row-validation-error";

import { ParsedProductRow } from "../../types/parsed-product-row";
import { PRODUCT_IMPORT_FIELDS } from "./product-import-fields";
import {
  getNumberProblemMessage,
  getRequiredFieldMessage,
  getTooLongMessage,
  PRODUCT_ROW_STATIC_MESSAGES,
  ProductRowValidationError,
} from "./product-validation-error";

export const validateProductRow = (
  row: ParsedProductRow,
): RowValidationResult<ParsedProductRow, ProductRowValidationError> | null => {
  for (const field of PRODUCT_IMPORT_FIELDS) {
    const value = row[field.key];

    if (field.type === "text") {
      const isEmpty = typeof value !== "string" || !value.trim();

      if (isExcelError(value)) {
        return {
          rowNumber: row.rowNumber,
          field: field.key,
          error: ProductRowValidationError.EXCEL_ERROR,
          message: getExcelErrorMessage(field.header, String(value)),
        };
      }

      if (field.required && isEmpty) {
        return {
          rowNumber: row.rowNumber,
          field: field.key,
          error: ProductRowValidationError.REQUIRED,
          message: getRequiredFieldMessage(field),
        };
      }

      if (
        !isEmpty &&
        field.maxLength !== undefined &&
        value.trim().length > field.maxLength
      ) {
        return {
          rowNumber: row.rowNumber,
          field: field.key,
          error: ProductRowValidationError.TOO_LONG,
          message: getTooLongMessage({ ...field, maxLength: field.maxLength }),
        };
      }

      continue;
    }

    if (value === undefined) {
      if (field.required) {
        return {
          rowNumber: row.rowNumber,
          field: field.key,
          error: ProductRowValidationError.REQUIRED,
          message: getRequiredFieldMessage(field),
        };
      }

      continue;
    }

    const isInvalid =
      typeof value !== "number" ||
      !Number.isFinite(value) ||
      (field.integer === true && !Number.isInteger(value)) ||
      (field.min !== undefined && value < field.min) ||
      (field.max !== undefined && value > field.max);

    if (isInvalid) {
      return {
        rowNumber: row.rowNumber,
        field: field.key,
        error: ProductRowValidationError.INVALID_NUMBER,
        message: getNumberProblemMessage(field, value as number),
      };
    }
  }

  if (row.maxOrderQty < row.minOrderQty) {
    return {
      rowNumber: row.rowNumber,
      field: "maxOrderQty",
      error: ProductRowValidationError.MAX_LESS_THAN_MIN,
      message:
        PRODUCT_ROW_STATIC_MESSAGES[ProductRowValidationError.MAX_LESS_THAN_MIN],
    };
  }

  return null;
};
