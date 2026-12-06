import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

/**
 * GET /api/stats/total-users
 * Returns total number of registered users
 */
export async function GET() {
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // Count total profiles
    const { count, error } = await supabase
      .from("profiles")
      .select("*", { count: "exact", head: true });

    if (error) {
      console.error("Error fetching user count:", error);
      return NextResponse.json({ totalUsers: 0 });
    }

    return NextResponse.json({ totalUsers: count || 0 });
  } catch (error) {
    console.error("Total users API error:", error);
    return NextResponse.json({ totalUsers: 0 });
  }
}
