"use client";

import { useState } from "react";
import { Info, Loader2, Plus, Trash2 } from "lucide-react";
import axios from "axios";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { todayLocalDate } from "@/lib/format-date";
import { roundQty } from "@/lib/quantity";

import { ProductPicker } from "@/features/product/components/product-picker";
import type { Product } from "@/features/product/types/product.types";

import { SALE_RETURN_TYPE } from "../constants/sale-return-status";
import { useCreateSaleReturn } from "../hooks/use-create-return";

type DirectReturnRow = {
  key: string;
  product: Product | null;
  quantity: string;
};

type DirectReturnFormProps = {
  onCancel: () => void;
  onCreated: () => void;
};

// A plain counter: crypto.randomUUID() is missing outside secure contexts
// (e.g. the app opened over plain http on a LAN address).
let rowKeySeq = 0;

function newRow(): DirectReturnRow {
  rowKeySeq += 1;

  return { key: `row-${rowKeySeq}`, product: null, quantity: "" };
}

/**
 * Return goods that have no outgoing record. Saving adds the quantities
 * straight back to stock — there is no approval step.
 */
export function DirectReturnForm({ onCancel, onCreated }: DirectReturnFormProps) {
  const { mutateAsync, isPending } = useCreateSaleReturn();

  const [returnedBy, setReturnedBy] = useState("");
  const [returnDate, setReturnDate] = useState(todayLocalDate);
  const [reason, setReason] = useState("");
  const [rows, setRows] = useState<DirectReturnRow[]>(() => [newRow()]);

  const selectedProductIds = rows
    .map((row) => row.product?.id)
    .filter((id): id is string => Boolean(id));

  const validItems = rows
    .map((row) => ({ product: row.product, quantity: Number(row.quantity) || 0 }))
    .filter(
      (row): row is { product: Product; quantity: number } =>
        row.product !== null && row.quantity > 0,
    );

  const totalReturnQty = roundQty(
    validItems.reduce((sum, { quantity }) => sum + quantity, 0),
  );

  function updateRow(key: string, patch: Partial<DirectReturnRow>) {
    setRows((prev) =>
      prev.map((row) => (row.key === key ? { ...row, ...patch } : row)),
    );
  }

  function removeRow(key: string) {
    setRows((prev) =>
      prev.length === 1 ? [newRow()] : prev.filter((row) => row.key !== key),
    );
  }

  async function handleSubmit() {
    if (!returnDate) {
      toast.error("Return date is required");
      return;
    }

    if (validItems.length === 0) {
      toast.error("Add at least one product with a quantity");
      return;
    }

    if (rows.some((row) => !row.product && Number(row.quantity) > 0)) {
      toast.error("Select a product for every row with a quantity");
      return;
    }

    if (rows.some((row) => row.product && !(Number(row.quantity) > 0))) {
      toast.error("Enter a quantity for every selected product");
      return;
    }

    try {
      await mutateAsync({
        returnType: SALE_RETURN_TYPE.DIRECT,
        returnedBy: returnedBy.trim() || null,
        returnDate,
        reason: reason.trim() || undefined,
        items: validItems.map(({ product, quantity }) => ({
          productId: product.id,
          quantity,
        })),
      });

      toast.success("Return saved and stock updated");
      onCreated();
    } catch (err) {
      const message = axios.isAxiosError(err)
        ? (err.response?.data?.error?.message ?? err.response?.data?.message)
        : undefined;

      toast.error(message ?? "Failed to save return");
    }
  }

  return (
    <>
      <ScrollArea className="min-h-0 flex-1">
        <div className="space-y-5 p-5">
          <div className="flex items-start gap-2 rounded-lg border border-violet-200 bg-violet-50 p-3 text-xs text-violet-800">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              For goods coming back without an outgoing record. Stock is added
              as soon as you save — there is no approval step.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="direct-returned-by">Returned By</Label>
              <Input
                id="direct-returned-by"
                placeholder="Customer / party name"
                value={returnedBy}
                onChange={(e) => setReturnedBy(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="direct-return-date">
                Return Date <span className="text-destructive">*</span>
              </Label>
              <Input
                id="direct-return-date"
                type="date"
                value={returnDate}
                onChange={(e) => setReturnDate(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="direct-return-reason">Reason</Label>
            <Textarea
              id="direct-return-reason"
              placeholder="Why are these items being returned?"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>

          <Separator />

          <div className="space-y-3">
            {rows.map((row, index) => (
              <div
                key={row.key}
                className="grid items-start gap-3 rounded-xl border p-3 md:grid-cols-[1fr_8rem_auto]"
              >
                <ProductPicker
                  label={`Product ${index + 1}`}
                  required
                  value={row.product?.id}
                  selectedProductIds={selectedProductIds}
                  onChange={(product) => updateRow(row.key, { product })}
                  onClear={() => updateRow(row.key, { product: null })}
                />

                <div className="space-y-3">
                  <Label htmlFor={`direct-qty-${row.key}`}>
                    Qty <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id={`direct-qty-${row.key}`}
                    type="number"
                    min={0}
                    step="any"
                    placeholder="0"
                    value={row.quantity}
                    onChange={(e) =>
                      updateRow(row.key, {
                        // Keep raw text so partial decimals like "1." stay editable.
                        quantity: e.target.value.replace(/[^0-9.]/g, ""),
                      })
                    }
                  />
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="justify-self-end text-muted-foreground hover:text-destructive md:mt-6"
                  onClick={() => removeRow(row.key)}
                  aria-label="Remove product"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setRows((prev) => [...prev, newRow()])}
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Product
            </Button>
          </div>
        </div>
      </ScrollArea>

      <div className="shrink-0 border-t bg-muted/20 p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">
              Total Return Quantity
            </p>
            <p className="text-xl font-bold tracking-tight">{totalReturnQty}</p>
          </div>

          <div className="flex items-center gap-3">
            <Button variant="outline" onClick={onCancel} disabled={isPending}>
              Cancel
            </Button>

            <Button
              onClick={handleSubmit}
              disabled={isPending || validItems.length === 0}
            >
              {isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save & Add to Stock"
              )}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
