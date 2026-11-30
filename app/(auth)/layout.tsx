import { redirect } from "next/navigation";

import { AuthenticationError } from "@/lib/errors/authentication-error";
import { SubscriptionExpiredError } from "@/lib/errors/subscription-expired-error";
import { getCurrentUser } from "@/features/users/service/get-current-user.service";

type AuthLayoutProps = {
  children: React.ReactNode;
};

export default async function AuthLayout({
  children,
}: AuthLayoutProps) {
  try {
    await getCurrentUser();
  } catch (error) {
    if (error instanceof AuthenticationError) {
      return children;
    }

    // Signed in, but the company's trial or subscription has ended.
    if (error instanceof SubscriptionExpiredError) {
      redirect("/subscription-expired");
    }

    throw error;
  }

  redirect("/inventory");
}