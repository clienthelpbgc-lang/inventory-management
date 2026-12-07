import { ValidationError } from "@/lib/errors";

import { getProductPurchaseHistory } from "./get-product-purchase-history.service";
import { getProductReturnHistory } from "./get-return-history.service";
import { getProductSaleHistory } from "./get-sale-history.service";
import {
  dateRangeSchema,
  pageParamsSchema,
  type DateRangeParams,
  type PageParams,
} from "./pagination";

export const PRODUCT_HISTORY_TYPES = ["purchase", "sale", "return"] as const;
export type ProductHistoryType = (typeof PRODUCT_HISTORY_TYPES)[number];

/** Most rows a single PDF export may contain. */
export const HISTORY_EXPORT_LIMIT = 5000;

export function isProductHistoryType(
  value: string,
): value is ProductHistoryType {
  return (PRODUCT_HISTORY_TYPES as readonly string[]).includes(value);
}

function assertHistoryType(type: string): asserts type is ProductHistoryType {
  if (!isProductHistoryType(type)) {
    throw new ValidationError(`Unknown history type "${type}"`);
  }
}

function parseDateRange(searchParams: URLSearchParams): DateRangeParams {
  const range = dateRangeSchema.safeParse({
    startDate: searchParams.get("startDate") || undefined,
    endDate: searchParams.get("endDate") || undefined,
  });
  if (!range.success) {
    throw new ValidationError(
      range.error.issues[0]?.message ?? "Invalid date range",
    );
  }
  return range.data;
}

function queryHistory(
  type: ProductHistoryType,
  productId: string,
  companyId: string,
  pageParams: PageParams,
  range: DateRangeParams,
) {
  switch (type) {
    case "purchase":
      return getProductPurchaseHistory(productId, companyId, pageParams, range);
    case "sale":
      return getProductSaleHistory(productId, companyId, pageParams, range);
    case "return":
      return getProductReturnHistory(productId, companyId, pageParams, range);
  }
}

/** One page of history for the table. */
export async function getProductHistory(
  type: string,
  productId: string,
  companyId: string,
  searchParams: URLSearchParams,
) {
  assertHistoryType(type);

  const parsed = pageParamsSchema.safeParse({
    page: searchParams.get("page") ?? undefined,
    pageSize: searchParams.get("pageSize") ?? undefined,
  });
  if (!parsed.success) {
    throw new ValidationError("Invalid page or pageSize");
  }

  return queryHistory(
    type,
    productId,
    companyId,
    parsed.data,
    parseDateRange(searchParams),
  );
}

/** Every row in the date range, for a PDF export. */
export async function getProductHistoryForExport(
  type: string,
  productId: string,
  companyId: string,
  searchParams: URLSearchParams,
) {
  assertHistoryType(type);

  const result = await queryHistory(
    type,
    productId,
    companyId,
    { page: 1, pageSize: HISTORY_EXPORT_LIMIT },
    parseDateRange(searchParams),
  );

  if (result.total > HISTORY_EXPORT_LIMIT) {
    throw new ValidationError(
      `This range has ${result.total.toLocaleString()} rows. Exports are limited to ${HISTORY_EXPORT_LIMIT.toLocaleString()}; please choose a shorter date range.`,
    );
  }

  return result;
}
