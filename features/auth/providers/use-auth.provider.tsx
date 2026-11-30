"use client";

import { createContext, ReactNode, useContext, useEffect } from "react";
import { useRouter } from "next/navigation";
import axios, { isAxiosError } from "axios";

import { toast } from "sonner";

import { createClient } from "@/lib/supabase/client";
import type { ApiErrorResponse } from "@/lib/common-types";
import { UserRole } from "../constants/user-role";
import type { SubscriptionStatus } from "@/features/company/utils/subscription";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  companyId: string;
  companyName: string;
  companyLogo: string | null;
  subscription: {
    status: SubscriptionStatus;
    daysLeft: number;
    showExpiryWarning: boolean;
    accessExpiresAt: string | null;
  };
};

type LoginData = {
  email: string;
  password: string;
};

type AuthContextType = {
  user: CurrentUser | null;
  isAuthenticated: boolean;
  logout: () => Promise<void>;
  hasRole: (...roles: UserRole[]) => boolean;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({
  children,
  initialUser,
}: {
  children: ReactNode;
  initialUser: CurrentUser;
}) {
  const supabase = createClient();
  const router = useRouter();

  const user = initialUser;

  // If the trial/subscription ends while the app is open, the next API call
  // returns 402. Send the user to the expired page instead of showing errors.
  useEffect(() => {
    const id = axios.interceptors.response.use(undefined, (error) => {
      const code = isAxiosError<ApiErrorResponse>(error)
        ? error.response?.data?.error?.code
        : undefined;

      if (
        error?.response?.status === 402 &&
        (code === "TRIAL_ENDED" || code === "SUBSCRIPTION_EXPIRED")
      ) {
        window.location.assign("/subscription-expired");
      }

      return Promise.reject(error);
    });

    return () => axios.interceptors.response.eject(id);
  }, []);

  async function logout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      toast.error("Failed to sign out");
      throw error;
    }

    toast.success("Signed out successfully");
    router.replace("/");
    router.refresh();
  }

  function hasRole(...roles: UserRole[]) {
    return roles.includes(user.role);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: true,
        logout,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
}
