export enum SupplierRowValidationError {
  INVALID_VALUE = "INVALID_VALUE",
  DUPLICATE_IN_FILE = "DUPLICATE_IN_FILE",
  DUPLICATE_EXISTING_SUPPLIER = "DUPLICATE_EXISTING_SUPPLIER",
}

export const SUPPLIER_ROW_STATIC_MESSAGES = {
  [SupplierRowValidationError.DUPLICATE_IN_FILE]:
    "Duplicate company name within the uploaded file.",
  [SupplierRowValidationError.DUPLICATE_EXISTING_SUPPLIER]:
    "A supplier with this company name already exists.",
} as const;
