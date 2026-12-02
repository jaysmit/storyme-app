import { NextRequest, NextResponse } from "next/server";
import { requireAdminAuth } from "@/lib/admin/auth";
import { createServiceClient } from "@/lib/supabase/server";

export interface SpendingControls {
  generation_paused: boolean;
  daily_cap_usd: number;
  alert_threshold_percent: number;
  last_alert_date: string | null;
  paused_at: string | null;
  paused_by: string | null;
}

export interface SpendingStatus {
  controls: SpendingControls;
  todaySpend: number;
  todayRequests: number;
  percentOfCap: number;
  capReached: boolean;
  alertTriggered: boolean;
}

/**
 * GET /api/admin/spending
 * Get current spending controls and today's status
 */
export async function GET(request: NextRequest) {
  const { error: authError, userId } = await requireAdminAuth();
  if (authError) return authError;

  try {
    const supabase = createServiceClient();

    // Get spending controls
    const { data: settings, error: settingsError } = await supabase
      .from("app_settings")
      .select("value")
      .eq("key", "spending_controls")
      .single();

    if (settingsError && settingsError.code !== "PGRST116") {
      throw settingsError;
    }

    const controls: SpendingControls = settings?.value || {
      generation_paused: false,
      daily_cap_usd: 50.0,
      alert_threshold_percent: 80,
      last_alert_date: null,
      paused_at: null,
      paused_by: null,
    };

    // Get today's spend from generation_logs
    const today = new Date().toISOString().split("T")[0];
    const { data: todayLogs, error: logsError } = await supabase
      .from("generation_logs")
      .select("estimated_cost_usd, status")
      .gte("created_at", `${today}T00:00:00Z`)
      .lte("created_at", `${today}T23:59:59Z`);

    if (logsError) {
      console.error("Error fetching today's logs:", logsError);
    }

    const completedLogs = (todayLogs || []).filter(
      (log) => log.status === "completed"
    );
    const todaySpend = completedLogs.reduce(
      (sum, log) => sum + (log.estimated_cost_usd || 0),
      0
    );

    const percentOfCap =
      controls.daily_cap_usd > 0
        ? (todaySpend / controls.daily_cap_usd) * 100
        : 0;

    const status: SpendingStatus = {
      controls,
      todaySpend,
      todayRequests: completedLogs.length,
      percentOfCap,
      capReached: todaySpend >= controls.daily_cap_usd,
      alertTriggered: percentOfCap >= controls.alert_threshold_percent,
    };

    return NextResponse.json(status);
  } catch (error) {
    console.error("Error fetching spending status:", error);
    return NextResponse.json(
      { error: "Failed to fetch spending status" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/admin/spending
 * Update spending controls (kill switch, daily cap, etc.)
 */
export async function PATCH(request: NextRequest) {
  const { error: authError, userId } = await requireAdminAuth();
  if (authError) return authError;

  try {
    const body = await request.json();
    const supabase = createServiceClient();

    // Get current settings
    const { data: current, error: fetchError } = await supabase
      .from("app_settings")
      .select("value")
      .eq("key", "spending_controls")
      .single();

    const currentControls: SpendingControls = current?.value || {
      generation_paused: false,
      daily_cap_usd: 50.0,
      alert_threshold_percent: 80,
      last_alert_date: null,
      paused_at: null,
      paused_by: null,
    };

    // Merge updates
    const updates: Partial<SpendingControls> = {};

    if (typeof body.generation_paused === "boolean") {
      updates.generation_paused = body.generation_paused;
      if (body.generation_paused) {
        updates.paused_at = new Date().toISOString();
        updates.paused_by = userId;
      } else {
        updates.paused_at = null;
        updates.paused_by = null;
      }
    }

    if (typeof body.daily_cap_usd === "number" && body.daily_cap_usd >= 0) {
      updates.daily_cap_usd = body.daily_cap_usd;
    }

    if (
      typeof body.alert_threshold_percent === "number" &&
      body.alert_threshold_percent >= 0 &&
      body.alert_threshold_percent <= 100
    ) {
      updates.alert_threshold_percent = body.alert_threshold_percent;
    }

    const newControls = { ...currentControls, ...updates };

    // Upsert settings
    const { error: updateError } = await supabase.from("app_settings").upsert(
      {
        key: "spending_controls",
        value: newControls,
        updated_at: new Date().toISOString(),
        updated_by: userId,
      },
      { onConflict: "key" }
    );

    if (updateError) {
      throw updateError;
    }

    console.log(
      `[SPENDING] Admin ${userId} updated spending controls:`,
      updates
    );

    return NextResponse.json({
      success: true,
      controls: newControls,
    });
  } catch (error) {
    console.error("Error updating spending controls:", error);
    return NextResponse.json(
      { error: "Failed to update spending controls" },
      { status: 500 }
    );
  }
}
