"use client";

import { ProductSupplier } from "../../types/product.types";
import { TablePagination, usePagination } from "./table-pagination";

interface SuppliersTableProps {
  suppliers: ProductSupplier[];
}

export function SuppliersTable({ suppliers }: SuppliersTableProps) {
  // Active suppliers first.
  const sorted = [...suppliers].sort(
    (a, b) => Number(b.isActive) - Number(a.isActive),
  );
  const pager = usePagination(sorted);

  if (suppliers.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-muted-foreground">
        No suppliers linked to this product.
      </p>
    );
  }

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="bg-muted/40 text-left text-muted-foreground">
              <th className="px-4 py-3 font-medium">Supplier</th>
              <th className="px-4 py-3 font-medium">Contact</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Phone</th>
              <th className="px-4 py-3 text-right font-medium">Lead Time</th>
              <th className="px-4 py-3 font-medium">Payment Term</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {pager.rows?.map((s) => (
              <tr
                key={s.id}
                className="border-t border-border/60 transition-colors hover:bg-muted/30"
              >
                <td className="px-4 py-3.5 font-medium text-foreground">
                  {s.companyName}
                </td>
                <td className="px-4 py-3.5 text-foreground">
                  {s.contactPersonName || "—"}
                </td>
                <td className="px-4 py-3.5 text-muted-foreground">
                  {s.email ? (
                    <a
                      href={`mailto:${s.email}`}
                      className="hover:text-foreground hover:underline"
                    >
                      {s.email}
                    </a>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="px-4 py-3.5 text-muted-foreground">
                  {s.phone ? (
                    <a
                      href={`tel:${s.phone}`}
                      className="hover:text-foreground hover:underline"
                    >
                      {s.phone}
                    </a>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="px-4 py-3.5 text-right text-foreground">
                  {s.estimatedDeliveryPeriod != null
                    ? `${s.estimatedDeliveryPeriod} days`
                    : "—"}
                </td>
                <td className="px-4 py-3.5 text-foreground">
                  {s.paymentTerm || "—"}
                </td>
                <td className="px-4 py-3.5">
                  <span
                    className={
                      s.isActive
                        ? "rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700"
                        : "rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
                    }
                  >
                    {s.isActive ? "Active" : "Inactive"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <TablePagination
        {...pager}
        label="suppliers"
        onPageChange={pager.setPage}
      />
    </>
  );
}
