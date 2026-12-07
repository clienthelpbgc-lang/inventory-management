import { z } from "zod";

import type { Paginated } from "../../types/product-details.type";

export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 50;

export const pageParamsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_PAGE_SIZE)
    .default(DEFAULT_PAGE_SIZE),
});

export type PageParams = z.infer<typeof pageParamsSchema>;

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected yyyy-MM-dd")
  .refine((v) => !Number.isNaN(Date.parse(v)), "Invalid date");

/** Optional inclusive date range, as "yyyy-MM-dd" strings. */
export const dateRangeSchema = z
  .object({
    startDate: isoDate.optional(),
    endDate: isoDate.optional(),
  })
  .refine((r) => !r.startDate || !r.endDate || r.startDate <= r.endDate, {
    message: "startDate must be on or before endDate",
  });

export type DateRangeParams = z.infer<typeof dateRangeSchema>;

export function toPaginated<T>(
  data: T[],
  total: number,
  { page, pageSize }: PageParams,
): Paginated<T> {
  return {
    data,
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}
