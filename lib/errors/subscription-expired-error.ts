import { AppError } from "./app-error";

export type SubscriptionExpiredReason = "trial_ended" | "expired";

/**
 * The company's demo or paid period has ended. API routes return 402 with
 * code TRIAL_ENDED or SUBSCRIPTION_EXPIRED so the client can show the right
 * message; tenant layouts redirect to the subscription-expired page.
 */
export class SubscriptionExpiredError extends AppError {
  public readonly reason: SubscriptionExpiredReason;

  constructor(reason: SubscriptionExpiredReason, cause?: unknown) {
    super(
      reason === "trial_ended"
        ? "Your free trial has ended"
        : "Your subscription has expired",
      402,
      reason === "trial_ended" ? "TRIAL_ENDED" : "SUBSCRIPTION_EXPIRED",
      cause,
    );
    this.reason = reason;
  }
}
