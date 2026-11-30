import "server-only";

import { subDays } from "date-fns";
import { gt } from "drizzle-orm";

import { companies } from "../schemas/company.schema";
import { GRACE_PERIOD_DAYS } from "../utils/subscription";

/**
 * SQL filter matching getSubscriptionState().hasAccess: the trial or paid
 * period (plus grace) hasn't ended. A NULL expiry never matches.
 */
export function companyHasAccess(now: Date = new Date()) {
  return gt(companies.accessExpiresAt, subDays(now, GRACE_PERIOD_DAYS));
}
