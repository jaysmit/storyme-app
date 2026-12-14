import { NextRequest, NextResponse } from "next/server";
import { requireAdminAuth } from "@/lib/admin/auth";
import { createServiceClient } from "@/lib/supabase/server";

/**
 * GET /api/admin/analytics/requests
 * Returns detailed request-level data for cost analysis
 */
export async function GET(request: NextRequest) {
  const { error: authError } = await requireAdminAuth();
  if (authError) return authError;

  const searchParams = request.nextUrl.searchParams;
  const bookId = searchParams.get("bookId");
  const limit = parseInt(searchParams.get("limit") || "100");
  const offset = parseInt(searchParams.get("offset") || "0");

  try {
    const supabase = createServiceClient();

    let query = supabase
      .from("generation_logs")
      .select(`
        id,
        book_id,
        user_id,
        event_type,
        page_number,
        status,
        estimated_cost_usd,
        pricing_version,
        cost_calculation_method,
        input_tokens,
        output_tokens,
        image_size,
        model_used,
        is_regenerate,
        duration_ms,
        error_message,
        created_at,
        completed_at
      `)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (bookId) {
      query = query.eq("book_id", bookId);
    }

    const { data: logs, error, count } = await query;

    if (error) throw error;

    // Calculate summary stats
    const summary = {
      totalRequests: logs?.length || 0,
      totalCost: logs?.reduce((sum, log) => sum + (log.estimated_cost_usd || 0), 0) || 0,
      byEventType: {} as Record<string, { count: number; cost: number }>,
      byStatus: {} as Record<string, number>,
      avgDurationMs: 0,
      regenerationCount: 0,
      regenerationCost: 0,
    };

    let totalDuration = 0;
    let durationCount = 0;

    logs?.forEach(log => {
      // By event type
      if (!summary.byEventType[log.event_type]) {
        summary.byEventType[log.event_type] = { count: 0, cost: 0 };
      }
      summary.byEventType[log.event_type].count++;
      summary.byEventType[log.event_type].cost += log.estimated_cost_usd || 0;

      // By status
      summary.byStatus[log.status] = (summary.byStatus[log.status] || 0) + 1;

      // Duration
      if (log.duration_ms) {
        totalDuration += log.duration_ms;
        durationCount++;
      }

      // Regenerations
      if (log.is_regenerate) {
        summary.regenerationCount++;
        summary.regenerationCost += log.estimated_cost_usd || 0;
      }
    });

    summary.avgDurationMs = durationCount > 0 ? totalDuration / durationCount : 0;

    return NextResponse.json({
      logs,
      summary,
      pagination: {
        limit,
        offset,
        total: count,
      },
    });
  } catch (error) {
    console.error("Error fetching request logs:", error);
    return NextResponse.json(
      { error: "Failed to fetch request logs" },
      { status: 500 }
    );
  }
}
