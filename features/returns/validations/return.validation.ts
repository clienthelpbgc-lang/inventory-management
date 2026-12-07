import { z } from "zod";

import { SALE_RETURN_TYPE } from "../constants/sale-return-status";

export const SaleReturnItemSchema = z.object({
  saleItemId: z.uuid("Sale item is required"),

  productId: z.uuid("Product is required"),

  quantity: z.coerce
    .number({
      error: "Quantity is required",
    })
    .positive("Quantity must be greater than 0"),
});

export const DirectReturnItemSchema = z.object({
  productId: z.uuid("Product is required"),

  quantity: z.coerce
    .number({
      error: "Quantity is required",
    })
    .positive("Quantity must be greater than 0"),
});

const returnDate = z.string().min(1, "Return date is required");

const reason = z
  .string()
  .trim()
  .max(1000, "Reason is too long")
  .nullable()
  .optional();

const AgainstSaleReturnSchema = z
  .object({
    // Optional for backward compatibility: older clients don't send it.
    returnType: z.literal(SALE_RETURN_TYPE.AGAINST_SALE).optional(),

    saleId: z.uuid("Sale is required"),

    returnDate,

    reason,

    items: z
      .array(SaleReturnItemSchema)
      .min(1, "At least one item is required"),
  })
  .refine(
    (data) => {
      const saleItemIds = data.items.map((item) => item.saleItemId);

      return new Set(saleItemIds).size === saleItemIds.length;
    },
    {
      path: ["items"],
      message: "Duplicate items are not allowed",
    },
  );

const DirectReturnSchema = z
  .object({
    returnType: z.literal(SALE_RETURN_TYPE.DIRECT),

    returnedBy: z
      .string()
      .trim()
      .max(255, "Returned by is too long")
      .nullable()
      .optional(),

    returnDate,

    reason,

    items: z
      .array(DirectReturnItemSchema)
      .min(1, "At least one item is required"),
  })
  .refine(
    (data) => {
      const productIds = data.items.map((item) => item.productId);

      return new Set(productIds).size === productIds.length;
    },
    {
      path: ["items"],
      message: "Duplicate products are not allowed",
    },
  );

export const CreateSaleReturnFormSchema = z.union([
  DirectReturnSchema,
  AgainstSaleReturnSchema,
]);

export const RejectSaleReturnSchema = z.object({
  rejectionReason: z
    .string()
    .trim()
    .max(1000, "Rejection reason is too long")
    .nullable()
    .optional(),
});
