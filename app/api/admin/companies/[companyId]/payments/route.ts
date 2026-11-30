import { NextRequest } from "next/server";
import { z } from "zod";

import { requirePlatformAdmin } from "@/features/admin-users/service/require-platform-admin.service";
import { recordCompanyPayment } from "@/features/company/service/company-subscription.service";
import { recordPaymentSchema } from "@/features/company/validations/subscription.validation";
import { NotFoundError } from "@/lib/errors/not-found-error";
import { routeHandler } from "@/lib/route-helpers/route-handlers";
import { validateRequest } from "@/lib/route-helpers/validate-request";

type RouteContext = {
  params: Promise<{ companyId: string }>;
};

// Cross-tenant: platform admins only.
export async function POST(request: NextRequest, context: RouteContext) {
  const { companyId } = await context.params;

  return routeHandler(async (req) => {
    const admin = await requirePlatformAdmin();

    if (!z.uuid().safeParse(companyId).success) {
      throw new NotFoundError("Company not found");
    }

    const data = await validateRequest(req, recordPaymentSchema);
    return recordCompanyPayment(companyId, data, admin.id);
  })(request);
}
