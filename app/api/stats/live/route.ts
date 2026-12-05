import { NextRequest, NextResponse } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";

/**
 * GET /api/stats/live
 * Returns live user count (active in last 5 minutes)
 */
export async function GET() {
  try {
    const supabase = createServiceClient();

    // Count active sessions in last 5 minutes
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();

    const { count, error } = await supabase
      .from("active_sessions")
      .select("*", { count: "exact", head: true })
      .gte("last_seen", fiveMinutesAgo);

    if (error) {
      console.error("Failed to get live count:", error);
      return NextResponse.json({ liveUsers: 0 });
    }

    return NextResponse.json({ liveUsers: count || 0 });
  } catch (error) {
    console.error("Live stats error:", error);
    return NextResponse.json({ liveUsers: 0 });
  }
}

/**
 * POST /api/stats/live
 * Heartbeat - update or create session
 * Body: { sessionId: string, pagePath?: string }
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const serviceClient = createServiceClient();

    const { sessionId, pagePath } = await request.json();

    if (!sessionId) {
      return NextResponse.json({ error: "Missing sessionId" }, { status: 400 });
    }

    // Get current user (may be null for anonymous)
    const {
      data: { user },
    } = await supabase.auth.getUser();

    // Upsert session
    const { error } = await serviceClient
      .from("active_sessions")
      .upsert(
        {
          session_id: sessionId,
          user_id: user?.id || null,
          last_seen: new Date().toISOString(),
          page_path: pagePath || null,
          is_anonymous: !user,
        },
        { onConflict: "session_id" }
      );

    if (error) {
      console.error("Failed to update session:", error);
    }

    // Clean up old sessions (run occasionally)
    if (Math.random() < 0.1) {
      // 10% chance to clean up
      await serviceClient.rpc("cleanup_inactive_sessions");
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Heartbeat error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
