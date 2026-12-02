/**
 * Spending controls check
 *
 * Used by generation routes to verify:
 * 1. Generation is not paused (kill switch)
 * 2. Daily spending cap not exceeded
 */

import { createClient } from "@supabase/supabase-js";

export interface SpendingCheckResult {
  allowed: boolean;
  reason: string;
  todaySpend: number;
  dailyCap: number;
  isPaused: boolean;
}

/**
 * Check if generation is currently allowed based on spending controls
 * Uses service role client so it works in any context
 */
export async function checkSpendingAllowed(): Promise<SpendingCheckResult> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  try {
    // Get spending controls
    const { data: settings, error: settingsError } = await supabase
      .from("app_settings")
      .select("value")
      .eq("key", "spending_controls")
      .single();

    // If no settings exist yet, allow generation
    if (settingsError) {
      if (settingsError.code === "PGRST116") {
        // No row found - settings not configured yet
        return {
          allowed: true,
          reason: "Settings not configured - allowing generation",
          todaySpend: 0,
          dailyCap: 50,
          isPaused: false,
        };
      }
      console.error("[SPENDING] Error fetching settings:", settingsError);
      // On error, allow generation but log it
      return {
        allowed: true,
        reason: "Error checking settings - allowing generation",
        todaySpend: 0,
        dailyCap: 50,
        isPaused: false,
      };
    }

    const controls = settings.value as {
      generation_paused: boolean;
      daily_cap_usd: number;
      alert_threshold_percent: number;
    };

    // Check kill switch
    if (controls.generation_paused) {
      return {
        allowed: false,
        reason: "Generation is paused by admin",
        todaySpend: 0,
        dailyCap: controls.daily_cap_usd,
        isPaused: true,
      };
    }

    // Get today's spend
    const today = new Date().toISOString().split("T")[0];
    const { data: todayLogs, error: logsError } = await supabase
      .from("generation_logs")
      .select("estimated_cost_usd")
      .eq("status", "completed")
      .gte("created_at", `${today}T00:00:00Z`)
      .lte("created_at", `${today}T23:59:59Z`);

    if (logsError) {
      console.error("[SPENDING] Error fetching today's logs:", logsError);
      // On error, allow but log
      return {
        allowed: true,
        reason: "Error checking spend - allowing generation",
        todaySpend: 0,
        dailyCap: controls.daily_cap_usd,
        isPaused: false,
      };
    }

    const todaySpend = (todayLogs || []).reduce(
      (sum, log) => sum + (log.estimated_cost_usd || 0),
      0
    );

    // Check daily cap
    if (todaySpend >= controls.daily_cap_usd) {
      return {
        allowed: false,
        reason: `Daily spending cap of $${controls.daily_cap_usd.toFixed(2)} reached`,
        todaySpend,
        dailyCap: controls.daily_cap_usd,
        isPaused: false,
      };
    }

    return {
      allowed: true,
      reason: "OK",
      todaySpend,
      dailyCap: controls.daily_cap_usd,
      isPaused: false,
    };
  } catch (error) {
    console.error("[SPENDING] Unexpected error:", error);
    // On unexpected error, allow generation but log
    return {
      allowed: true,
      reason: "Unexpected error - allowing generation",
      todaySpend: 0,
      dailyCap: 50,
      isPaused: false,
    };
  }
}

/**
 * Quick check if generation is paused (for UI display)
 */
export async function isGenerationPaused(): Promise<boolean> {
  const result = await checkSpendingAllowed();
  return result.isPaused;
}
