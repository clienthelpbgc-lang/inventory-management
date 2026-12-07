import z from "zod";

import {
  DirectReturnItemSchema,
  SaleReturnItemSchema,
} from "../validations/return.validation";
import {
  SaleReturnStatus,
  SaleReturnType,
} from "../constants/sale-return-status";

export type CreateSaleReturnItemFormType = z.infer<
  typeof SaleReturnItemSchema
>;

export type CreateDirectReturnItemFormType = z.infer<
  typeof DirectReturnItemSchema
>;

export type CreateAgainstSaleReturnFormType = {
  returnType?: "AGAINST_SALE";
  saleId: string;
  returnDate: string;
  reason?: string | null;
  items: CreateSaleReturnItemFormType[];
};

export type CreateDirectReturnFormType = {
  returnType: "DIRECT";
  returnedBy?: string | null;
  returnDate: string;
  reason?: string | null;
  items: CreateDirectReturnItemFormType[];
};

export type CreateSaleReturnFormType =
  | CreateAgainstSaleReturnFormType
  | CreateDirectReturnFormType;

export type CreateSaleReturnType = {
  companyId: string;
  returnType: SaleReturnType;
  saleId: string | null;
  returnedBy: string | null;
  returnNumber: string;
  returnDate: string;
  reason: string | null;
  totalItems: number;
  totalReturnedQty: number;
  createdByUserId: string;
  status?: SaleReturnStatus;
  approvedByUserId?: string | null;
  approvedAt?: Date | null;
};

export type SaleReturnItemType = {
  saleReturnId: string;
  saleItemId: string | null;
  productId: string;
  quantity: number;
};

export type GetSaleReturnsParams = {
  page?: number;
  status?: SaleReturnStatus;
  returnType?: SaleReturnType;
  startDate?: string;
  endDate?: string;
  search?: string;
  sortOrder?: "asc" | "desc";
};
