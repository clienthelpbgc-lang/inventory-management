import { SQL, and, eq, gte, ilike, lte, or } from "drizzle-orm";

import { SALE_RETURN_TYPE } from "../constants/sale-return-status";
import { saleReturns } from "../schemas/sale-return.schema";
import { GetSaleReturnsParams } from "../types/return.type";

export function buildSaleReturnWhereClause(
  companyId: string,
  { status, returnType, startDate, endDate, search }: GetSaleReturnsParams,
): SQL {
  const filters: SQL[] = [eq(saleReturns.companyId, companyId)];

  if (status) {
    filters.push(eq(saleReturns.status, status));
  }

  // The export route passes the raw request body, so ignore unknown values
  // instead of letting Postgres reject an invalid enum literal.
  if (returnType && Object.values(SALE_RETURN_TYPE).includes(returnType)) {
    filters.push(eq(saleReturns.returnType, returnType));
  }

  if (startDate) {
    filters.push(gte(saleReturns.returnDate, startDate));
  }

  if (endDate) {
    filters.push(lte(saleReturns.returnDate, endDate));
  }

  if (search?.trim()) {
    const pattern = `%${search.trim()}%`;

    filters.push(
      or(
        ilike(saleReturns.returnNumber, pattern),
        ilike(saleReturns.returnedBy, pattern),
      )!,
    );
  }

  return and(...filters)!;
}
