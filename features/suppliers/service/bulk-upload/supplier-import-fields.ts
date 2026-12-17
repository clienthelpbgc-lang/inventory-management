import { ParsedSupplierRow } from "../../types/parsed-supplier-row";

export type SupplierImportFieldKey = keyof Omit<ParsedSupplierRow, "rowNumber">;

export type SupplierImportField = {
  key: SupplierImportFieldKey;
  header: string;
  width: number;
  required: boolean;
  type: "text" | "number";
  // Shown on the Instructions sheet.
  rule?: string;
};

// Single source of truth for the bulk supplier import template: column
// headers/order and required vs optional. Value rules come from
// CreateSupplierFormSchema, so bulk upload and the Add Supplier form agree.
export const SUPPLIER_IMPORT_FIELDS: SupplierImportField[] = [
  { key: "companyName", header: "Company Name", width: 35, type: "text", required: true, rule: "Must be unique. Up to 255 characters." },
  { key: "contactPersonName", header: "Contact Person", width: 25, type: "text", required: false },
  { key: "email", header: "Email", width: 30, type: "text", required: false, rule: "Must be a valid email address." },
  { key: "phone", header: "Phone", width: 18, type: "text", required: false, rule: "10-digit Indian mobile number, optionally prefixed with +91." },
  { key: "address", header: "Address", width: 40, type: "text", required: false },
  { key: "description", header: "Description", width: 40, type: "text", required: false },
  { key: "gst", header: "GST Number", width: 20, type: "text", required: false, rule: "15-character GSTIN, e.g. 22AAAAA0000A1Z5." },
  { key: "estimatedDeliveryPeriod", header: "Est. Delivery Period (days)", width: 26, type: "number", required: false, rule: "Whole number of days, 0 or more." },
  { key: "paymentTerm", header: "Payment Term", width: 20, type: "text", required: false },
];

export const SUPPLIER_IMPORT_SHEET_NAME = "Supplier Import";
