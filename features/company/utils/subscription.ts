import { addDays, addMonths } from "date-fns";

import { COMPANY_PLAN, type CompanyPlan } from "../constants/company-plan";

/** Length of a new company's free demo. */
export const TRIAL_LENGTH_MONTHS = 1;

/** Extra days of access after accessExpiresAt before the company is blocked. */
export const GRACE_PERIOD_DAYS = 0;

/** Show the "ends in X days" warning when this many days or fewer are left. */
export const EXPIRY_WARNING_DAYS = 7;

export const SUBSCRIPTION_STATUS = {
  TRIAL: "trial",
  ACTIVE: "active",
  TRIAL_ENDED: "trial_ended",
  EXPIRED: "expired",
} as const;

export type SubscriptionStatus =
  (typeof SUBSCRIPTION_STATUS)[keyof typeof SUBSCRIPTION_STATUS];

export type SubscriptionState = {
  status: SubscriptionStatus;
  hasAccess: boolean;
  /** Whole days until access ends (rounded up); 0 once it has ended. */
  daysLeft: number;
  /** True while access is on and daysLeft <= EXPIRY_WARNING_DAYS. */
  showExpiryWarning: boolean;
  accessExpiresAt: Date | null;
};

type SubscriptionFields = {
  plan: CompanyPlan | string;
  accessExpiresAt: Date | string | null;
};

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function toDate(value: Date | string | null): Date | null {
  if (value === null) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Derives a company's subscription status from its stored fields. Never store
 * the result: it depends on the current time.
 *
 * A missing accessExpiresAt means no access (fails closed), so every company
 * must have it set at onboarding.
 */
export function getSubscriptionState(
  company: SubscriptionFields,
  now: Date = new Date(),
): SubscriptionState {
  const accessExpiresAt = toDate(company.accessExpiresAt);
  const isTrial = company.plan !== COMPANY_PLAN.PAID;

  const cutoff = accessExpiresAt
    ? addDays(accessExpiresAt, GRACE_PERIOD_DAYS)
    : null;
  const hasAccess = cutoff !== null && cutoff.getTime() > now.getTime();

  const daysLeft =
    hasAccess && accessExpiresAt
      ? Math.max(
          0,
          Math.ceil((accessExpiresAt.getTime() - now.getTime()) / MS_PER_DAY),
        )
      : 0;

  let status: SubscriptionStatus;
  if (hasAccess) {
    status = isTrial ? SUBSCRIPTION_STATUS.TRIAL : SUBSCRIPTION_STATUS.ACTIVE;
  } else {
    status = isTrial
      ? SUBSCRIPTION_STATUS.TRIAL_ENDED
      : SUBSCRIPTION_STATUS.EXPIRED;
  }

  return {
    status,
    hasAccess,
    daysLeft,
    showExpiryWarning: hasAccess && daysLeft <= EXPIRY_WARNING_DAYS,
    accessExpiresAt,
  };
}

/**
 * Where a newly paid period starts and ends. If the company still has access,
 * the new period starts at the current expiry, so no remaining trial or paid
 * days are lost. If access has already ended, it starts now.
 */
export function computePaymentPeriod(
  currentExpiresAt: Date | string | null,
  months: number,
  now: Date = new Date(),
): { periodStart: Date; periodEnd: Date } {
  if (!Number.isInteger(months) || months < 1) {
    throw new RangeError("months must be a positive whole number");
  }

  const current = toDate(currentExpiresAt);
  const periodStart =
    current && current.getTime() > now.getTime() ? current : now;

  return { periodStart, periodEnd: addMonths(periodStart, months) };
}

/** Initial values for a newly onboarded company's demo period. */
export function getInitialTrial(now: Date = new Date()) {
  return {
    plan: COMPANY_PLAN.TRIAL,
    trialStartedAt: now,
    accessExpiresAt: addMonths(now, TRIAL_LENGTH_MONTHS),
  };
}
