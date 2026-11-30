import { z } from "zod";

export const MAX_PAYMENT_MONTHS = 24;
export const MAX_TRIAL_EXTENSION_DAYS = 90;

export const recordPaymentSchema = z.object({
  months: z.coerce
    .number()
    .int("Months must be a whole number")
    .min(1, "At least 1 month")
    .max(MAX_PAYMENT_MONTHS, `At most ${MAX_PAYMENT_MONTHS} months`),
  amount: z.coerce
    .number()
    .min(0, "Amount can't be negative")
    .max(9_999_999_999, "Amount is too large"),
  /** YYYY-MM-DD; when the money was received. Defaults to today. */
  paidOn: z.iso.date("Enter a valid date").optional(),
  note: z.string().trim().max(500, "Note is too long").optional(),
});

export const extendTrialSchema = z.object({
  days: z.coerce
    .number()
    .int("Days must be a whole number")
    .min(1, "At least 1 day")
    .max(MAX_TRIAL_EXTENSION_DAYS, `At most ${MAX_TRIAL_EXTENSION_DAYS} days`),
});

export type RecordPaymentInput = z.infer<typeof recordPaymentSchema>;
export type ExtendTrialInput = z.infer<typeof extendTrialSchema>;
