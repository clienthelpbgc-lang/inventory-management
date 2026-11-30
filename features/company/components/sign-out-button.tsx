"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

/** Standalone sign-out for pages rendered outside AuthProvider. */
export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function handleSignOut() {
    setPending(true);
    const { error } = await createClient().auth.signOut();

    if (error) {
      setPending(false);
      toast.error("Failed to sign out");
      return;
    }

    router.replace("/");
    router.refresh();
  }

  return (
    <Button variant="outline" onClick={handleSignOut} disabled={pending}>
      <LogOut className="mr-2 h-4 w-4" />
      {pending ? "Signing out…" : "Sign out"}
    </Button>
  );
}
