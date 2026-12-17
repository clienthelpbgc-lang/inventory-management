import {
  getExcelErrorMessage,
  isExcelError,
} from "@/lib/bulk-upload/excel-error";
import { RowValidationResult } from "@/lib/bulk-upload/row-validation-error";

import { ParsedSupplierRow } from "../../types/parsed-supplier-row";
import { CreateSupplierFormSchema } from "../../validations/suppliers.validation";
import { SUPPLIER_IMPORT_FIELDS } from "./supplier-import-fields";
import { SupplierRowValidationError } from "./supplier-validation-error";

export type SupplierRowError = RowValidationResult<
  ParsedSupplierRow,
  SupplierRowValidationError
>;

// Reuses the Add Supplier form schema so both entry points enforce the same
// rules. Reports the first problem per row, like product import.
export const validateSupplierRows = (
  rows: ParsedSupplierRow[],
): SupplierRowError[] => {
  const errors: SupplierRowError[] = [];

  for (const { rowNumber, ...values } of rows) {
    // A broken formula (e.g. #N/A) would otherwise pass as text.
    const excelErrorField = SUPPLIER_IMPORT_FIELDS.find(
      (field) => field.type === "text" && isExcelError(values[field.key]),
    );

    if (excelErrorField) {
      errors.push({
        rowNumber,
        field: excelErrorField.key,
        error: SupplierRowValidationError.INVALID_VALUE,
        message: getExcelErrorMessage(
          excelErrorField.header,
          String(values[excelErrorField.key]),
        ),
      });
      continue;
    }

    const result = CreateSupplierFormSchema.safeParse(values);

    if (result.success) continue;

    const issue = result.error.issues[0];

    errors.push({
      rowNumber,
      field: (issue?.path[0] as keyof ParsedSupplierRow) ?? "companyName",
      error: SupplierRowValidationError.INVALID_VALUE,
      message: issue?.message ?? "Invalid value.",
    });
  }

  return errors;
};
