import {
  SUBSCRIPTION_STATUS,
  type SubscriptionStatus,
} from "../utils/subscription";

export const SUBSCRIPTION_STATUS_CONFIG: Record<
  SubscriptionStatus,
  { label: string; className: string }
> = {
  [SUBSCRIPTION_STATUS.TRIAL]: {
    label: "Trial",
    className: "bg-blue-50 text-blue-700 border-blue-200",
  },
  [SUBSCRIPTION_STATUS.ACTIVE]: {
    label: "Paid",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  [SUBSCRIPTION_STATUS.TRIAL_ENDED]: {
    label: "Trial ended",
    className: "bg-red-50 text-red-700 border-red-200",
  },
  [SUBSCRIPTION_STATUS.EXPIRED]: {
    label: "Expired",
    className: "bg-red-50 text-red-700 border-red-200",
  },
};
