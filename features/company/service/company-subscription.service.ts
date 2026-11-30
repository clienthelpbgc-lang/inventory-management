import "server-only";

import { addDays } from "date-fns";
import { desc, eq } from "drizzle-orm";

import { db } from "@/db";
import { BusinessRuleError } from "@/lib/errors/business-rule-error";
import { NotFoundError } from "@/lib/errors/not-found-error";
import { ValidationError } from "@/lib/errors/validation-error";
import { mapDatabaseError } from "@/lib/errors/map-database-error";
import { AppError } from "@/lib/errors/app-error";
import { toAppDate } from "@/lib/time-zone";

import { COMPANY_PLAN } from "../constants/company-plan";
import { companyPayments } from "../schemas/company-payment.schema";
import { companies } from "../schemas/company.schema";
import { computePaymentPeriod, getSubscriptionState } from "../utils/subscription";
import type {
  ExtendTrialInput,
  RecordPaymentInput,
} from "../validations/subscription.validation";

/*
 * Platform-admin only: callers must have passed requirePlatformAdmin().
 * Access is always decided by companies.access_expires_at; payments are the
 * history behind it and are written in the same transaction.
 */

function rethrow(error: unknown): never {
  if (error instanceof AppError) throw error;
  mapDatabaseError(error);
}

/** A YYYY-MM-DD date stored at noon UTC, so it shows as that date in any zone. */
function paidAtFromDate(paidOn: string | undefined, now: Date) {
  if (!paidOn || paidOn === toAppDate(now)) return now;

  if (paidOn > toAppDate(now)) {
    throw new ValidationError("Payment date can't be in the future");
  }

  return new Date(`${paidOn}T12:00:00Z`);
}

export async function recordCompanyPayment(
  companyId: string,
  input: RecordPaymentInput,
  adminId: string,
) {
  const now = new Date();
  const paidAt = paidAtFromDate(input.paidOn, now);

  try {
    return await db.transaction(async (tx) => {
      // Row lock: two payments recorded at once must stack, not overwrite.
      const [company] = await tx
        .select({ accessExpiresAt: companies.accessExpiresAt })
        .from(companies)
        .where(eq(companies.id, companyId))
        .for("update");

      if (!company) throw new NotFoundError("Company not found");

      const { periodStart, periodEnd } = computePaymentPeriod(
        company.accessExpiresAt,
        input.months,
        now,
      );

      const [payment] = await tx
        .insert(companyPayments)
        .values({
          companyId,
          amount: input.amount.toFixed(2),
          months: input.months,
          periodStart,
          periodEnd,
          paidAt,
          note: input.note || null,
          recordedBy: adminId,
        })
        .returning();

      await tx
        .update(companies)
        .set({
          plan: COMPANY_PLAN.PAID,
          accessExpiresAt: periodEnd,
          updatedAt: now,
        })
        .where(eq(companies.id, companyId));

      return payment;
    });
  } catch (error) {
    rethrow(error);
  }
}

/**
 * Gives a trial company more demo days: from the current end date if the
 * trial is still running, otherwise from now.
 */
export async function extendCompanyTrial(
  companyId: string,
  input: ExtendTrialInput,
) {
  const now = new Date();

  try {
    return await db.transaction(async (tx) => {
      const [company] = await tx
        .select({
          plan: companies.plan,
          accessExpiresAt: companies.accessExpiresAt,
        })
        .from(companies)
        .where(eq(companies.id, companyId))
        .for("update");

      if (!company) throw new NotFoundError("Company not found");

      if (company.plan !== COMPANY_PLAN.TRIAL) {
        throw new BusinessRuleError(
          "This company is on a paid plan. Record a payment instead.",
        );
      }

      const current = company.accessExpiresAt;
      const base = current && current > now ? current : now;
      const accessExpiresAt = addDays(base, input.days);

      await tx
        .update(companies)
        .set({ accessExpiresAt, updatedAt: now })
        .where(eq(companies.id, companyId));

      return { accessExpiresAt };
    });
  } catch (error) {
    rethrow(error);
  }
}

export type CompanySubscriptionDetail = {
  plan: string;
  status: ReturnType<typeof getSubscriptionState>["status"];
  daysLeft: number;
  trialStartedAt: string | null;
  accessExpiresAt: string | null;
  payments: {
    id: string;
    amount: string;
    months: number;
    periodStart: string;
    periodEnd: string;
    paidAt: string;
    note: string | null;
    recordedByName: string | null;
  }[];
};

export async function getCompanySubscription(
  companyId: string,
): Promise<CompanySubscriptionDetail> {
  try {
    const [company, payments] = await Promise.all([
      db.query.companies.findFirst({
        where: eq(companies.id, companyId),
        columns: { plan: true, trialStartedAt: true, accessExpiresAt: true },
      }),
      db.query.companyPayments.findMany({
        where: eq(companyPayments.companyId, companyId),
        orderBy: [desc(companyPayments.paidAt), desc(companyPayments.createdAt)],
        with: { recordedByAdmin: { columns: { name: true } } },
      }),
    ]);

    if (!company) throw new NotFoundError("Company not found");

    const state = getSubscriptionState(company);

    return {
      plan: company.plan,
      status: state.status,
      daysLeft: state.daysLeft,
      trialStartedAt: company.trialStartedAt?.toISOString() ?? null,
      accessExpiresAt: company.accessExpiresAt?.toISOString() ?? null,
      payments: payments.map((payment) => ({
        id: payment.id,
        amount: payment.amount,
        months: payment.months,
        periodStart: payment.periodStart.toISOString(),
        periodEnd: payment.periodEnd.toISOString(),
        paidAt: payment.paidAt.toISOString(),
        note: payment.note,
        recordedByName: payment.recordedByAdmin?.name ?? null,
      })),
    };
  } catch (error) {
    rethrow(error);
  }
}
