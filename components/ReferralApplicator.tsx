"use client";

import { useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { showSuccess } from "@/components/ui/Toast";

/**
 * Checks localStorage for a pending referral code and applies it after signup.
 * This runs client-side since localStorage isn't accessible from server routes.
 */
export default function ReferralApplicator() {
  const hasApplied = useRef(false);
  const supabase = createClient();

  useEffect(() => {
    async function applyReferralCode() {
      // Only run once
      if (hasApplied.current) return;

      // Check if there's a pending referral code
      const referralCode = localStorage.getItem("referralCode");
      if (!referralCode) return;

      // Check if user is logged in
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      hasApplied.current = true;

      try {
        const res = await fetch("/api/referral", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ referralCode }),
        });

        const data = await res.json();

        if (res.ok && data.success) {
          // Clear the referral code from localStorage
          localStorage.removeItem("referralCode");

          // Show success message
          showSuccess(
            "Welcome bonus!",
            `You received ${data.bonusTokens} bonus tokens from your friend's referral!`
          );

          console.log("[REFERRAL] Successfully applied referral code:", referralCode);
        } else if (data.error === "Already referred") {
          // User was already referred, clear the code
          localStorage.removeItem("referralCode");
        } else if (data.error === "Cannot refer yourself") {
          // Can't refer yourself, clear the code
          localStorage.removeItem("referralCode");
        } else {
          console.log("[REFERRAL] Could not apply referral:", data.error);
        }
      } catch (error) {
        console.error("[REFERRAL] Error applying referral code:", error);
      }
    }

    applyReferralCode();
  }, [supabase.auth]);

  // This component doesn't render anything
  return null;
}
