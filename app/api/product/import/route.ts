import { NextRequest, NextResponse } from "next/server";

import { createBulkProducts } from "@/features/product/service/bulk-upload/create-bulk-products.service";
import { parseProductTemplate } from "@/features/product/service/bulk-upload/parse-product-template.service";
import { validateProductRows } from "@/features/product/service/bulk-upload/validate-product-rows.service";
import { checkDuplicateProductRows } from "@/features/product/service/bulk-upload/check-duplicate-product-rows.service";
import { matchProductRowSuppliers } from "@/features/product/service/bulk-upload/match-product-row-suppliers.service";
import { getCurrentUser } from "@/features/users/service/get-current-user.service";
import { isPreviewRequest } from "@/lib/bulk-upload/is-preview-request";
import { mergeRowErrors } from "@/lib/bulk-upload/merge-row-errors";
import { ValidationError } from "@/lib/errors";
import { handleApiError } from "@/lib/errors/handle-api-error";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      throw new ValidationError("Excel file is required.");
    }

    const { companyId } = await getCurrentUser();

    const rows = await parseProductTemplate(file);

    if (rows.length === 0) {
      throw new ValidationError("The uploaded file has no product rows.");
    }

    const errors = mergeRowErrors(
      validateProductRows(rows),
      await checkDuplicateProductRows(rows, companyId),
    );

    const supplierMatches = await matchProductRowSuppliers(rows, companyId);

    if (isPreviewRequest(request)) {
      // Show which suppliers each row will be linked to; an unmatched name
      // doesn't block the import, that supplier is just not linked.
      const previewRows = rows.map((row) => {
        const rowMatches = supplierMatches.get(row.rowNumber);

        if (!row.supplier || !rowMatches) return row;

        return {
          ...row,
          supplier: rowMatches
            .map(({ name, match }) =>
              match.status === "matched"
                ? match.supplier.companyName
                : match.status === "ambiguous"
                  ? `${name} (matches several suppliers, won't be linked)`
                  : match.status === "inactive"
                    ? `${name} (inactive, won't be linked)`
                    : `${name} (not found, won't be linked)`,
            )
            .join(", "),
        };
      });

      return NextResponse.json({
        success: true,
        data: { rows: previewRows, errors },
      });
    }

    if (errors.length > 0) {
      return NextResponse.json(
        { success: false, message: "Validation failed.", errors },
        { status: 400 },
      );
    }

    const createdProducts = await createBulkProducts(
      rows,
      companyId,
      supplierMatches,
    );

    return NextResponse.json({
      success: true,
      message: `${createdProducts?.length ?? 0} products imported successfully.`,
      data: createdProducts,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
