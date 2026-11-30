import { redirect } from "next/navigation";
import { Clock, Mail } from "lucide-react";

import { getCurrentUser } from "@/features/users/service/get-current-user.service";
import { SignOutButton } from "@/features/company/components/sign-out-button";
import { AuthenticationError } from "@/lib/errors/authentication-error";
import { AuthorizationError } from "@/lib/errors/authorization-error";
import {
  SubscriptionExpiredError,
  type SubscriptionExpiredReason,
} from "@/lib/errors/subscription-expired-error";
import { SUPPORT_EMAIL } from "@/lib/support-contact";

const COPY: Record<
  SubscriptionExpiredReason,
  { title: string; body: string; mailSubject: string }
> = {
  trial_ended: {
    title: "Your free trial has ended",
    body: "Thanks for trying Inventory Edge. To keep using it, please contact us to start a paid subscription. Your data is safe and will be there when you continue.",
    mailSubject: "Continue after free trial",
  },
  expired: {
    title: "Your subscription has expired",
    body: "Your subscription period has ended. Please contact us to renew. Your data is safe and will be available again as soon as it's renewed.",
    mailSubject: "Renew subscription",
  },
};

export default async function SubscriptionExpiredPage() {
  // Re-derive the reason on the server rather than trusting a query param,
  // and send anyone who doesn't belong here to the right place.
  let reason: SubscriptionExpiredReason | null = null;

  try {
    await getCurrentUser();
  } catch (error) {
    if (error instanceof SubscriptionExpiredError) {
      reason = error.reason;
    } else if (error instanceof AuthenticationError) {
      redirect("/");
    } else if (error instanceof AuthorizationError) {
      redirect("/unauthorized");
    } else {
      throw error;
    }
  }

  // Access is active again (e.g. payment recorded), so back to the app.
  if (!reason) redirect("/inventory");

  const copy = COPY[reason];
  const mailto = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(copy.mailSubject)}`;

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background via-muted/30 to-background px-6">
      <div className="w-full max-w-lg rounded-2xl border bg-card p-10 text-center shadow-lg">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-amber-100">
          <Clock className="h-10 w-10 text-amber-600" />
        </div>

        <h1 className="text-3xl font-bold tracking-tight">{copy.title}</h1>

        <p className="mt-3 text-muted-foreground">{copy.body}</p>

        <a
          href={mailto}
          className="mx-auto mt-6 flex w-fit items-center gap-2 rounded-xl border bg-muted/30 px-4 py-3 text-sm font-medium hover:bg-muted"
        >
          <Mail className="h-4 w-4" />
          {SUPPORT_EMAIL}
        </a>

        <div className="mt-8 flex justify-center">
          <SignOutButton />
        </div>
      </div>
    </main>
  );
}
