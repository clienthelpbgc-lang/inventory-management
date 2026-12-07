import { getProductHistorySummary } from "./get-product-history-summary.service";
import { getProductMetrics } from "./get-product-metrics.service";
import { getProductOverview } from "./get-product-overview.service";
import { getProductSuppliers } from "./get-product-supplier.service";

/**
 * Above-the-fold data only. Purchase / sale / return history rows are
 * fetched lazily via getProductHistory when the user expands a section.
 */
export async function getProductDetail(productId: string, companyId: string) {
  const [productOverview, metrics, suppliers, historySummary] =
    await Promise.all([
      getProductOverview(productId, companyId),
      getProductMetrics(productId, companyId),
      getProductSuppliers(productId, companyId),
      getProductHistorySummary(productId, companyId),
    ]);

  if (!productOverview || !metrics) {
    return null;
  }

  return {
    id: productOverview.id,
    productOverview,
    metrics,
    suppliers,
    historySummary,
  };
}
