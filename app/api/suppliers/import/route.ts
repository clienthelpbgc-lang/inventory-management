import { NextRequest, NextResponse } from "next/server";

import { checkDuplicateSupplierRows } from "@/features/suppliers/service/bulk-upload/check-duplicate-supplier-rows.service";
import { createBulkSuppliers } from "@/features/suppliers/service/bulk-upload/create-bulk-suppliers.service";
import { parseSupplierTemplate } from "@/features/suppliers/service/bulk-upload/parse-supplier-template.service";
import { validateSupplierRows } from "@/features/suppliers/service/bulk-upload/validate-supplier-rows.service";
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

    const rows = await parseSupplierTemplate(file);

    if (rows.length === 0) {
      throw new ValidationError("The uploaded file has no supplier rows.");
    }

    const errors = mergeRowErrors(
      validateSupplierRows(rows),
      await checkDuplicateSupplierRows(rows, companyId),
    );

    if (isPreviewRequest(request)) {
      return NextResponse.json({ success: true, data: { rows, errors } });
    }

    if (errors.length > 0) {
      return NextResponse.json(
        { success: false, message: "Validation failed.", errors },
        { status: 400 },
      );
    }

    const createdSuppliers = await createBulkSuppliers(rows, companyId);

    return NextResponse.json({
      success: true,
      message: `${createdSuppliers?.length ?? 0} suppliers imported successfully.`,
      data: createdSuppliers,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
