import type {
  SaleReturnStatus,
  SaleReturnType,
} from "@/features/returns/constants/sale-return-status";
import { ProductSupplier } from "./product.types";

export type PurchaseHistory = {
  purchaseQty: number;
  purchasePrice: number;
  purchaseNumber: string;
  supplier: {
    id: string;
    supplierName: string;
  };
  purchaseDate: Date;
  challanNumber?: string;
  invoiceNumber?: string;
};

export type SaleHistory = {
  saleQty: number;
  sellingPrice: number;
  saleNumber: string;
  soldTo?: string;
  saleDate: Date;
  workOrderNumber?: string;
  challanNumber?: string;
  invoiceNumber?: string;
};

export type ReturnHistory = {
  returnQty: number;
  returnNumber: string;
  returnType: SaleReturnType;
  returnDate: string | Date;
  status: SaleReturnStatus;
  reason?: string;
  saleNumber?: string;
  returnedBy?: string;
};

export type ProductMetrics = {
  // Inventory
  openingStock: number;
  currentStock: number;
  unitCost: number | null;

  // Purchases
  totalPurchasedQty: number;
  totalPurchaseValue: number;
  averagePurchasePrice: number;
  latestPurchasePrice?: number;
  lastPurchaseDate?: Date;

  // Sales
  totalSoldQty: number;
  totalSalesValue: number;
  averageSellingPrice: number;
  latestSellingPrice?: number;
  lastSaleDate?: Date;

};

export type ProductOverview = {
  name: string;
  description?: string;
  category: string;
  unit: string;
  minOrderQty: number;
  maxOrderQty: number;
  reorderQty: number;
  location?: string;
  images?: string[];
  lastUpdatedAt?: Date;
};

export type ProductHistorySummary = {
  purchaseCount: number;
  saleCount: number;
  returnCount: number;
  approvedReturnQty: number;
};

export type ProductHistoryType = "purchase" | "sale" | "return";

export type Paginated<T> = {
  data: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type ProductHistoryMap = {
  purchase: PurchaseHistory[];
  sale: SaleHistory[];
  return: ReturnHistory[];
};

export type ProductDashboard = {
  id: string;
  productOverview: ProductOverview;
  metrics: ProductMetrics;
  suppliers: ProductSupplier[];
  historySummary: ProductHistorySummary;
};