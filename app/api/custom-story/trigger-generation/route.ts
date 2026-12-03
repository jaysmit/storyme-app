import { NextRequest, NextResponse } from "next/server";
import { waitUntil } from "@vercel/functions";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { GENERATION_CONFIG, type PageStatus } from "@/lib/types";
import { calculatePagesToTrigger, generateWorkerId } from "@/lib/generation-manager";

interface CustomBookMetadata {
  isCustomStory: true;
  bookTitle: string;
  script: { pageNumber: number; title: string; imageDescription: string; storyText: string }[];
}

// Check if a page is stuck in generating (claim expired or stalled)
function isPageStuck(page: PageStatus): boolean {
  if (page.status !== "generating") return false;

  // If no claimedAt, it's stuck
  if (!page.claimedAt) return true;

  // Check if claim has expired (5 minutes)
  const claimAge = Date.now() - new Date(page.claimedAt).getTime();
  return claimAge > GENERATION_CONFIG.CLAIM_TIMEOUT_MS;
}

// POST /api/custom-story/trigger-generation - Trigger pending pages for a custom book
export async function POST(request: NextRequest) {
  console.log(`[custom-story/trigger] POST request received`);

  try {
    const body = await request.json();
    const { bookId, internalSecret } = body;

    console.log(`[custom-story/trigger] bookId=${bookId?.substring(0, 8)}..., hasInternalSecret=${!!internalSecret}`);

    if (!bookId) {
      return NextResponse.json({ error: "Missing bookId" }, { status: 400 });
    }

    // Allow internal calls or authenticated users
    let supabase;
    if (internalSecret === process.env.CRON_SECRET) {
      console.log(`[custom-story/trigger] Using service client (internal call)`);
      supabase = createServiceClient();
    } else {
      console.log(`[custom-story/trigger] Using user client (checking auth)`);
      supabase = await createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        console.log(`[custom-story/trigger] Auth failed - no user`);
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      console.log(`[custom-story/trigger] Authenticated as user ${user.id.substring(0, 8)}...`);
    }

    // Get the book
    const { data: book, error: fetchError } = await supabase
      .from("books")
      .select("id, status, page_statuses, metadata")
      .eq("id", bookId)
      .single();

    if (fetchError || !book) {
      return NextResponse.json({ error: "Book not found" }, { status: 404 });
    }

    // Verify it's a custom story
    const metadata = book.metadata as CustomBookMetadata;
    if (!metadata?.isCustomStory) {
      return NextResponse.json({ error: "Not a custom story book" }, { status: 400 });
    }

    // Only trigger for generating books
    if (book.status !== "generating_full" && book.status !== "incomplete") {
      return NextResponse.json({
        message: "Book is not generating",
        status: book.status,
      });
    }

    let pageStatuses = (book.page_statuses || []) as PageStatus[];

    console.log(`[custom-story/trigger] Page statuses:`, pageStatuses.map(p => ({
      pageId: p.pageId,
      status: p.status,
      claimedAt: p.claimedAt,
      isStuck: isPageStuck(p)
    })));

    // Check for stuck pages (generating but claim expired) and reset them to pending
    const stuckPages = pageStatuses.filter(isPageStuck);
    console.log(`[custom-story/trigger] Found ${stuckPages.length} stuck pages out of ${pageStatuses.length} total`);

    if (stuckPages.length > 0) {
      console.log(`[custom-story/trigger] Resetting stuck pages to pending:`, stuckPages.map(p => p.pageId));

      // Reset stuck pages to pending
      pageStatuses = pageStatuses.map((p) => {
        if (isPageStuck(p)) {
          return {
            ...p,
            status: "pending" as const,
            claimedBy: undefined,
            claimedAt: undefined,
            generationId: undefined,
            retryCount: (p.retryCount || 0) + 1,
          };
        }
        return p;
      });

      // Update the database
      await supabase
        .from("books")
        .update({
          page_statuses: pageStatuses,
          updated_at: new Date().toISOString(),
        })
        .eq("id", bookId);
    }

    // Calculate pages to trigger
    const { pagesToTrigger } = calculatePagesToTrigger(pageStatuses, GENERATION_CONFIG.DEFAULT_CONCURRENCY);

    // Check completion status
    const completed = pageStatuses.filter((p) => p.status === "completed").length;
    const pending = pageStatuses.filter((p) => p.status === "pending").length;
    const generating = pageStatuses.filter((p) => p.status === "generating" && !isPageStuck(p)).length;
    const failed = pageStatuses.filter((p) => p.status === "failed").length;

    console.log(`[custom-story/trigger] Book ${bookId.substring(0, 8)}: completed=${completed}/${pageStatuses.length}, pending=${pending}, generating=${generating}, failed=${failed}`);

    // Check if all pages are done (completed or failed)
    const allDone = pageStatuses.every((p) => p.status === "completed" || p.status === "failed");
    if (allDone) {
      const allComplete = failed === 0;
      const newStatus = allComplete ? "completed" : "incomplete";

      console.log(`[custom-story/trigger] Book ${bookId.substring(0, 8)} finished: ${newStatus}`);

      await supabase
        .from("books")
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq("id", bookId);

      return NextResponse.json({
        message: `Book ${newStatus}`,
        allComplete,
        completed,
        failed,
      });
    }

    if (pagesToTrigger.length === 0) {
      return NextResponse.json({
        message: "No pages need triggering (pages may be generating)",
        completed,
        pending,
        generating,
      });
    }

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://storyme-app-roan.vercel.app";
    const workerId = generateWorkerId();

    console.log(`[custom-story/trigger] Triggering ${pagesToTrigger.length} pages for book ${bookId.substring(0, 8)}...`);

    // Use waitUntil to ensure fetch calls complete even after response is sent
    const triggerPromises = pagesToTrigger.map((page) =>
      fetch(`${baseUrl}/api/custom-story/generate-page`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookId,
          pageId: page.pageId,
          pageNumber: page.pageNumber,
          workerId,
          internalSecret: process.env.CRON_SECRET,
        }),
      })
        .then((res) => {
          console.log(`[custom-story/trigger] Triggered ${page.pageId}: status=${res.status}`);
          return res;
        })
        .catch((err) => {
          console.error(`[custom-story/trigger] Failed to trigger ${page.pageId}:`, err);
        })
    );

    // Keep the function alive until all triggers complete
    waitUntil(Promise.all(triggerPromises));

    return NextResponse.json({
      success: true,
      triggeredPages: pagesToTrigger.map((p) => p.pageId),
      stuckPagesReset: stuckPages.length,
    });
  } catch (error) {
    console.error("[custom-story/trigger] Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to trigger generation" },
      { status: 500 }
    );
  }
}

// GET /api/custom-story/trigger-generation - Get generation status
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const bookId = url.searchParams.get("bookId");

  if (!bookId) {
    return NextResponse.json({ error: "Missing bookId" }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: book, error } = await supabase
    .from("books")
    .select("id, status, page_statuses, preview_pages")
    .eq("id", bookId)
    .eq("user_id", user.id)
    .single();

  if (error || !book) {
    return NextResponse.json({ error: "Book not found" }, { status: 404 });
  }

  const pageStatuses = (book.page_statuses || []) as PageStatus[];
  const completed = pageStatuses.filter((p) => p.status === "completed").length;
  const pending = pageStatuses.filter((p) => p.status === "pending").length;
  const generating = pageStatuses.filter((p) => p.status === "generating").length;
  const failed = pageStatuses.filter((p) => p.status === "failed").length;

  return NextResponse.json({
    status: book.status,
    totalPages: pageStatuses.length,
    completed,
    pending,
    generating,
    failed,
    allComplete: completed === pageStatuses.length,
    previewPages: book.preview_pages,
  });
}
