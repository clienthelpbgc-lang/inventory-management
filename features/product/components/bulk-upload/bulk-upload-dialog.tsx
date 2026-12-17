"use client";

import { BulkUploadDialog as SharedBulkUploadDialog } from "@/components/bulk-upload/bulk-upload-dialog";
import { previewBulkImport } from "@/lib/bulk-upload/preview-bulk-import";

import { useBulkImportProducts } from "../../hooks/use-bulk-import-products";
import { PRODUCT_IMPORT_FIELDS } from "../../service/bulk-upload/product-import-fields";

const previewProducts = (file: File) =>
  previewBulkImport("/api/product/import", file);

export function BulkUploadDialog() {
  const { mutateAsync, isPending } = useBulkImportProducts();

  return (
    <SharedBulkUploadDialog
      title="Bulk Product Upload"
      description="Upload a completed product template, review the rows, then import them."
      successMessage="Products imported successfully"
      columns={PRODUCT_IMPORT_FIELDS}
      isUploading={isPending}
      preview={previewProducts}
      upload={mutateAsync}
    />
  );
}
