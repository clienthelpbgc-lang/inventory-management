"use client";

import { AlertTriangle } from "lucide-react";

import { useAuth } from "@/features/auth/providers/use-auth.provider";
import { APP_TIME_ZONE } from "@/lib/time-zone";
import { SUPPORT_EMAIL } from "@/lib/support-contact";
import { SUBSCRIPTION_STATUS } from "../utils/subscription";

// Fixed zone so the server render and the browser show the same date.
const endDate = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: APP_TIME_ZONE,
});

/** Warns that the trial or paid period ends soon. Hidden otherwise. */
export function SubscriptionBanner() {
  const { user } = useAuth();
  const subscription = user?.subscription;

  if (!subscription?.showExpiryWarning) return null;

  const { daysLeft, accessExpiresAt, status } = subscription;
  const what =
    status === SUBSCRIPTION_STATUS.TRIAL
      ? "Your free trial"
      : "Your subscription";
  const when =
    daysLeft <= 1 ? "within a day" : `in ${daysLeft} days`;

  return (
    <div
      role="status"
      className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-6 py-2 text-sm text-amber-900"
    >
      <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
      <span>
        {what} ends {when} {accessExpiresAt && `(${endDate.format(new Date(accessExpiresAt))})`}. Contact{" "}
        <a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium underline">
          {SUPPORT_EMAIL}
        </a>{" "}
        to continue without interruption.
      </span>
    </div>
  );
}
