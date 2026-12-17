"use client";

import { BulkUploadDialog } from "@/components/bulk-upload/bulk-upload-dialog";
import { previewBulkImport } from "@/lib/bulk-upload/preview-bulk-import";

import { useBulkImportSuppliers } from "../../hooks/use-bulk-import-suppliers";
import { SUPPLIER_IMPORT_FIELDS } from "../../service/bulk-upload/supplier-import-fields";

const previewSuppliers = (file: File) =>
  previewBulkImport("/api/suppliers/import", file);

export function SupplierBulkUploadDialog() {
  const { mutateAsync, isPending } = useBulkImportSuppliers();

  return (
    <BulkUploadDialog
      title="Bulk Supplier Upload"
      description="Upload a completed supplier template, review the rows, then import them."
      successMessage="Suppliers imported successfully"
      columns={SUPPLIER_IMPORT_FIELDS}
      isUploading={isPending}
      preview={previewSuppliers}
      upload={mutateAsync}
    />
  );
}
