// lib/auth/require-access.ts

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/features/users/service/get-current-user.service";
import { ACCESS, assertRoleAllowed } from "@/features/auth/constants/access";
import { AuthenticationError } from "@/lib/errors/authentication-error";
import { AuthorizationError } from "@/lib/errors/authorization-error";
import { SubscriptionExpiredError } from "@/lib/errors/subscription-expired-error";

export async function requireAccess(group: keyof typeof ACCESS) {
  let user;

  // Section layouts re-run on client-side navigation without the parent
  // (app) layout, so they must redirect on the same errors it does.
  try {
    user = await getCurrentUser();
  } catch (error) {
    if (error instanceof AuthenticationError) redirect("/");
    if (error instanceof AuthorizationError) redirect("/unauthorized");
    if (error instanceof SubscriptionExpiredError) {
      redirect("/subscription-expired");
    }
    throw error;
  }

  if (!assertRoleAllowed(user.role, group)) {
    redirect("/unauthorized");
  }

  return user;
}
