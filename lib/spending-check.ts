/**
 * Spending controls check
 *
 * Used by generation routes to verify:
 * 1. Generation is not paused (kill switch)
 * 2. Global daily spending cap not exceeded
 * 3. Per-user daily token limit not exceeded
 * 4. User is not suspended
 */

import { createClient } from "@supabase/supabase-js";
import { sendSpendingAlertEmail, isEmailConfigured } from "./email";

export interface SpendingCheckResult {
  allowed: boolean;
  reason: string;
  todaySpend: number;
  dailyCap: number;
  isPaused: boolean;
}

export interface UserSpendingCheckResult {
  allowed: boolean;
  reason: string;
  tokensAvailable: number;
  dailyLimit: number;
  tokensUsedToday: number;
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

/**
 * Check per-user spending limits
 * Verifies user is not suspended and within daily token limits
 */
export async function checkUserSpendingAllowed(
  userId: string,
  tokensNeeded: number = 1
): Promise<UserSpendingCheckResult> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  try {
    // Get user profile
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("tokens, daily_token_limit, tokens_used_today, last_usage_reset, is_suspended, suspended_reason")
      .eq("id", userId)
      .single();

    if (error || !profile) {
      return {
        allowed: false,
        reason: "User profile not found",
        tokensAvailable: 0,
        dailyLimit: 0,
        tokensUsedToday: 0,
      };
    }

    // Check if suspended
    if (profile.is_suspended) {
      return {
        allowed: false,
        reason: profile.suspended_reason || "Account suspended",
        tokensAvailable: 0,
        dailyLimit: profile.daily_token_limit || 50,
        tokensUsedToday: 0,
      };
    }

    // Reset daily usage if new day
    const today = new Date().toISOString().split("T")[0];
    let tokensUsedToday = profile.tokens_used_today || 0;

    if (profile.last_usage_reset !== today) {
      tokensUsedToday = 0;
    }

    // Check if has enough tokens
    if ((profile.tokens || 0) < tokensNeeded) {
      return {
        allowed: false,
        reason: "Insufficient tokens",
        tokensAvailable: profile.tokens || 0,
        dailyLimit: profile.daily_token_limit || 50,
        tokensUsedToday,
      };
    }

    // Check daily limit
    const dailyLimit = profile.daily_token_limit || 50;
    if (tokensUsedToday + tokensNeeded > dailyLimit) {
      return {
        allowed: false,
        reason: "Daily generation limit reached. Try again tomorrow.",
        tokensAvailable: profile.tokens || 0,
        dailyLimit,
        tokensUsedToday,
      };
    }

    return {
      allowed: true,
      reason: "OK",
      tokensAvailable: profile.tokens || 0,
      dailyLimit,
      tokensUsedToday,
    };
  } catch (error) {
    console.error("[USER_SPENDING] Unexpected error:", error);
    // On unexpected error, allow (global checks will still apply)
    return {
      allowed: true,
      reason: "Error checking user limits",
      tokensAvailable: 0,
      dailyLimit: 50,
      tokensUsedToday: 0,
    };
  }
}

/**
 * Record token usage for a user (updates daily tracking)
 */
export async function recordUserTokenUsage(
  userId: string,
  tokensUsed: number
): Promise<{ success: boolean; error?: string }> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const today = new Date().toISOString().split("T")[0];

  try {
    // Get current profile
    const { data: profile } = await supabase
      .from("profiles")
      .select("last_usage_reset, tokens_used_today")
      .eq("id", userId)
      .single();

    const shouldReset = profile?.last_usage_reset !== today;

    const { error } = await supabase
      .from("profiles")
      .update({
        tokens_used_today: shouldReset ? tokensUsed : (profile?.tokens_used_today || 0) + tokensUsed,
        last_usage_reset: today,
      })
      .eq("id", userId);

    if (error) {
      console.error("[USER_SPENDING] Error recording usage:", error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error("[USER_SPENDING] Unexpected error recording usage:", error);
    return { success: false, error: "Failed to record usage" };
  }
}

/**
 * Check if spending has reached alert threshold and send notification if needed
 * Should be called after each successful generation
 */
export async function checkAndSendSpendingAlert(): Promise<void> {
  // Skip if email not configured
  if (!isEmailConfigured()) {
    return;
  }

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

    if (settingsError || !settings) {
      return; // No settings configured
    }

    const controls = settings.value as {
      generation_paused: boolean;
      daily_cap_usd: number;
      alert_threshold_percent: number;
      last_alert_date?: string;
    };

    const threshold = controls.alert_threshold_percent || 80;
    const today = new Date().toISOString().split("T")[0];

    // Check if alert already sent today
    if (controls.last_alert_date === today) {
      return; // Already sent today
    }

    // Get today's spend
    const { data: todayLogs } = await supabase
      .from("generation_logs")
      .select("estimated_cost_usd")
      .eq("status", "completed")
      .gte("created_at", `${today}T00:00:00Z`)
      .lte("created_at", `${today}T23:59:59Z`);

    const todaySpend = (todayLogs || []).reduce(
      (sum, log) => sum + (log.estimated_cost_usd || 0),
      0
    );

    const percentUsed = (todaySpend / controls.daily_cap_usd) * 100;

    // Check if threshold exceeded
    if (percentUsed >= threshold) {
      console.log(`[SPENDING] Alert threshold reached: ${percentUsed.toFixed(1)}% >= ${threshold}%`);

      // Send alert email
      const result = await sendSpendingAlertEmail({
        todaySpend,
        dailyCap: controls.daily_cap_usd,
        percentUsed,
      });

      if (result.success) {
        // Update last_alert_date to prevent duplicate alerts today
        const updatedControls = {
          ...controls,
          last_alert_date: today,
        };

        await supabase
          .from("app_settings")
          .update({ value: updatedControls })
          .eq("key", "spending_controls");

        console.log(`[SPENDING] Alert sent and recorded for ${today}`);
      }
    }
  } catch (error) {
    console.error("[SPENDING] Error checking spending alert:", error);
    // Don't throw - this is a non-critical background task
  }
}
