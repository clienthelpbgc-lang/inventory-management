import {
  index,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

import { adminUsers } from "@/features/admin-users/schemas/admin-user.schema";

import { companies } from "./company.schema";

/**
 * History of payments recorded by platform admins. Log only: access is
 * decided by companies.access_expires_at, which is updated in the same
 * transaction that inserts a row here. Server-only (RLS on).
 */
export const companyPayments = pgTable(
  "company_payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id")
      .references(() => companies.id)
      .notNull(),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    months: integer("months").notNull(),
    periodStart: timestamp("period_start", { withTimezone: true }).notNull(),
    periodEnd: timestamp("period_end", { withTimezone: true }).notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true }).notNull(),
    note: text("note"),
    recordedBy: uuid("recorded_by").references(() => adminUsers.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("company_payments_company_paid_at_idx").on(
      table.companyId,
      table.paidAt,
    ),
  ],
).enableRLS();
