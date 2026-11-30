import {
  boolean,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

import { COMPANY_PLAN } from "../constants/company-plan";

export const companyPlanEnum = pgEnum(
  "company_plan",
  Object.values(COMPANY_PLAN) as [string, ...string[]],
);

export const companies = pgTable("companies", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  gst: text("gst"),
  address: text("address"),
  description: text("description"),
  logoUrl: text("logo_url"),
  website: text("website"),
  contactPersonName: text("contact_person_name"),
  contactPersonEmail: text("contact_person_email"),
  contactPersonPhone: text("contact_person_phone"),
  // Manual block switch, independent of the subscription dates below.
  isActive: boolean("is_active").notNull().default(true),

  // Subscription. Access is allowed while accessExpiresAt is in the future;
  // `plan` only decides which message is shown once it has passed.
  plan: companyPlanEnum("plan").notNull().default(COMPANY_PLAN.TRIAL),
  trialStartedAt: timestamp("trial_started_at", { withTimezone: true }),
  accessExpiresAt: timestamp("access_expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", {
    withTimezone: true,
  })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", {
    withTimezone: true,
  })
    .notNull()
    .defaultNow(),
  lastLowStockAlertSentAt: timestamp("last_low_stock_alert_sent_at", {
    withTimezone: true,
  }),
  lastLowStockWhatsappSentAt: timestamp("last_low_stock_whatsapp_sent_at", {
    withTimezone: true,
  }),
});
