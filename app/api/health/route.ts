import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

/**
 * GET /api/health
 * Health check endpoint for uptime monitoring
 * Returns 200 if all systems operational, 503 if issues detected
 */
export async function GET() {
  const checks = {
    status: "ok" as "ok" | "degraded" | "down",
    timestamp: new Date().toISOString(),
    services: {
      api: true,
      database: false,
      storage: false,
    },
  };

  try {
    // Check database connection
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    const { error: dbError } = await supabase
      .from("profiles")
      .select("id")
      .limit(1);

    checks.services.database = !dbError;

    // Check storage
    const { error: storageError } = await supabase.storage.getBucket("photos");
    checks.services.storage = !storageError;

    // Determine overall status
    const allHealthy = Object.values(checks.services).every(Boolean);
    const anyHealthy = Object.values(checks.services).some(Boolean);

    if (allHealthy) {
      checks.status = "ok";
    } else if (anyHealthy) {
      checks.status = "degraded";
    } else {
      checks.status = "down";
    }

    const statusCode = checks.status === "ok" ? 200 : checks.status === "degraded" ? 200 : 503;

    return NextResponse.json(checks, { status: statusCode });
  } catch (error) {
    console.error("[HEALTH] Check failed:", error);
    return NextResponse.json(
      {
        status: "down",
        timestamp: new Date().toISOString(),
        error: "Health check failed",
      },
      { status: 503 }
    );
  }
}
