import { useEffect } from "react";
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import axios from "axios";
import type {
  Paginated,
  ProductHistoryMap,
  ProductHistoryType,
} from "../types/product-details.type";

export const HISTORY_PAGE_SIZE = 10;
const STALE_TIME = 1000 * 60 * 5;

/** Inclusive date range as "yyyy-MM-dd" strings; either end may be open. */
export type HistoryDateRange = { startDate?: string; endDate?: string };

type HistoryPage<T extends ProductHistoryType> = Paginated<
  ProductHistoryMap[T][number]
>;

/**
 * Key is nested under ["product-detail", productId] so invalidating the
 * product detail also invalidates every page of its history.
 */
function historyKey(
  productId: string,
  type: ProductHistoryType,
  page: number,
  range: HistoryDateRange,
) {
  return [
    "product-detail",
    productId,
    "history",
    type,
    {
      page,
      startDate: range.startDate ?? null,
      endDate: range.endDate ?? null,
    },
  ] as const;
}

async function fetchHistoryPage<T extends ProductHistoryType>(
  productId: string,
  type: T,
  page: number,
  range: HistoryDateRange,
): Promise<HistoryPage<T>> {
  const response = await axios.get(
    `/api/product/detail/${productId}/history/${type}`,
    {
      params: {
        page,
        pageSize: HISTORY_PAGE_SIZE,
        startDate: range.startDate,
        endDate: range.endDate,
      },
    },
  );
  return response.data.data;
}

export function prefetchProductHistory(
  queryClient: QueryClient,
  productId: string,
  type: ProductHistoryType,
  range: HistoryDateRange = {},
  page = 1,
) {
  return queryClient.prefetchQuery({
    queryKey: historyKey(productId, type, page, range),
    queryFn: () => fetchHistoryPage(productId, type, page, range),
    staleTime: STALE_TIME,
  });
}

/**
 * Loads one page of a product's history, paginated in the database.
 * The previous page stays on screen while the next one loads, and the
 * following page is prefetched so "Next" feels instant.
 */
export function useProductHistory<T extends ProductHistoryType>(
  productId: string,
  type: T,
  page: number,
  range: HistoryDateRange,
) {
  const queryClient = useQueryClient();
  const { startDate, endDate } = range;

  const query = useQuery<HistoryPage<T>>({
    queryKey: historyKey(productId, type, page, range),
    queryFn: () => fetchHistoryPage(productId, type, page, range),
    enabled: !!productId,
    placeholderData: keepPreviousData,
    staleTime: STALE_TIME,
    gcTime: 1000 * 60 * 10,
    refetchOnWindowFocus: false,
    retry: 1,
  });

  const totalPages = query.data?.totalPages ?? 0;
  useEffect(() => {
    if (!query.isPlaceholderData && page < totalPages) {
      prefetchProductHistory(
        queryClient,
        productId,
        type,
        { startDate, endDate },
        page + 1,
      );
    }
  }, [
    queryClient,
    productId,
    type,
    page,
    startDate,
    endDate,
    totalPages,
    query.isPlaceholderData,
  ]);

  return query;
}
