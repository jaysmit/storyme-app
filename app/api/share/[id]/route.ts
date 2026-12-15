import { NextRequest, NextResponse } from "next/server";
import { createServiceClient, createClient } from "@/lib/supabase/server";

/**
 * GET /api/share/[id]
 * Get public book info for social sharing
 * Logged-in users get full access, guests get first 5 pages free
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    console.log("[SHARE] Looking up book:", id);

    // Check if user is logged in
    let isLoggedIn = false;
    try {
      const userSupabase = await createClient();
      const { data: { user } } = await userSupabase.auth.getUser();
      isLoggedIn = !!user;
      console.log("[SHARE] User logged in:", isLoggedIn);
    } catch {
      // Not logged in, that's fine
      isLoggedIn = false;
    }

    // Check if service role key is configured
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      console.error("[SHARE] SUPABASE_SERVICE_ROLE_KEY is not configured!");
      return NextResponse.json({ error: "Server configuration error" }, { status: 500 });
    }

    const supabase = createServiceClient();

    // Get book - try with profile join first, fall back to book only
    let book;
    let error;

    // First try with profile join
    const { data: bookWithProfile, error: joinError } = await supabase
      .from("books")
      .select(`
        id,
        status,
        created_at,
        preview_pages,
        generation_config,
        metadata,
        page_statuses,
        user_id,
        profiles!books_user_id_fkey (
          name
        )
      `)
      .eq("id", id)
      .single();

    console.log("[SHARE] First query result:", {
      hasData: !!bookWithProfile,
      error: joinError?.message,
      code: joinError?.code
    });

    if (joinError) {
      // If join failed (possibly no profile), try without join
      console.log("[SHARE] Profile join failed, trying without:", joinError.message);
      const { data: bookOnly, error: bookError } = await supabase
        .from("books")
        .select(`
          id,
          status,
          created_at,
          preview_pages,
          generation_config,
          metadata,
          page_statuses,
          user_id
        `)
        .eq("id", id)
        .single();

      console.log("[SHARE] Second query result:", {
        hasData: !!bookOnly,
        error: bookError?.message,
        code: bookError?.code
      });

      book = bookOnly;
      error = bookError;
    } else {
      book = bookWithProfile;
      error = null;
    }

    if (error || !book) {
      console.error("[SHARE] Book lookup failed:", { id, error: error?.message, code: error?.code });
      return NextResponse.json({ error: "Book not found" }, { status: 404 });
    }

    // Extract metadata
    const metadata = book.metadata as {
      bookTitle?: string;
      storySlug?: string;
      isCustomStory?: boolean;
    } | null;

    // Get title from metadata
    const title = metadata?.bookTitle || "A Magical Storybook";

    console.log("[SHARE] Book found:", { id: book.id, status: book.status, title });

    // Extract cover URL from preview_pages
    const previewPages = book.preview_pages as Array<{ page_number: number; url: string }> | null;
    const coverPage = previewPages?.find(p => p.page_number === 0);
    const cover_url = coverPage?.url || null;

    // For non-completed books, return a "creating" status with debug info
    if (book.status !== "completed" && book.status !== "purchased") {
      // Include page status debug info
      const pageStatuses = (book.page_statuses || []) as Array<{
        pageId: string;
        pageNumber: number;
        status: string;
        error?: string;
        retryCount?: number;
        claimedAt?: string;
        claimedBy?: string;
      }>;

      const failedPages = pageStatuses.filter(p => p.status === "failed");
      const pendingPages = pageStatuses.filter(p => p.status === "pending");
      const generatingPages = pageStatuses.filter(p => p.status === "generating");
      const completedPages = pageStatuses.filter(p => p.status === "completed");

      return NextResponse.json({
        id: book.id,
        status: "creating",
        title,
        cover_url,
        message: "This book is still being created. Check back soon!",
        debug: {
          bookStatus: book.status,
          totalPages: pageStatuses.length,
          completed: completedPages.length,
          failed: failedPages.length,
          pending: pendingPages.length,
          generating: generatingPages.length,
          failedDetails: failedPages.map(p => ({
            pageNumber: p.pageNumber,
            pageId: p.pageId,
            error: p.error,
            retryCount: p.retryCount,
          })),
          generatingDetails: generatingPages.map(p => ({
            pageNumber: p.pageNumber,
            pageId: p.pageId,
            claimedAt: p.claimedAt,
            claimedBy: p.claimedBy,
            retryCount: p.retryCount,
          })),
          pendingDetails: pendingPages.map(p => ({
            pageNumber: p.pageNumber,
            pageId: p.pageId,
          })),
        },
      });
    }

    // Get page count from generation_config
    const generationConfig = book.generation_config as { pageCount?: number; blueprintId?: string } | null;
    const page_count = generationConfig?.pageCount || previewPages?.length || 0;

    // Get story title if it's a template book
    let story_title: string | undefined;
    const blueprintId = generationConfig?.blueprintId;
    if (blueprintId && !blueprintId.startsWith("custom-") && !metadata?.isCustomStory) {
      const { data: story } = await supabase
        .from("stories")
        .select("title")
        .eq("slug", blueprintId)
        .maybeSingle();
      story_title = story?.title;
    }

    // Get owner name - profiles may not exist if join failed
    const profiles = (book as { profiles?: { name?: string } }).profiles;
    const owner_name = profiles?.name || "A Fable & Me Creator";

    // Get personalized pages for story text
    const personalizedPages = (book as { personalized_pages?: Array<{ page_number: number; story_text: string }> }).personalized_pages || [];
    const scriptPages = metadata?.isCustomStory ? (metadata as { script?: Array<{ pageNumber: number; storyText: string }> }).script || [] : [];

    // Build pages array for preview
    // Logged-in users get full access, guests get first N pages free
    // TODO: Set back to 5 when ready to enforce preview limit
    const FREE_PREVIEW_PAGES = 999; // Dev mode: show all pages
    const sortedPages = [...(previewPages || [])].sort((a, b) => a.page_number - b.page_number);

    const pages = sortedPages.map(p => {
      // Get story text from personalized_pages or script
      const personalizedPage = personalizedPages.find(pp => pp.page_number === p.page_number);
      const scriptPage = scriptPages.find(sp => sp.pageNumber === p.page_number);
      const story_text = personalizedPage?.story_text || scriptPage?.storyText || "";

      return {
        page_number: p.page_number,
        url: p.url, // Include URL for all pages (thumbnails need it)
        title: p.page_number === 0 ? "Cover" : `Page ${p.page_number}`,
        story_text: story_text || null,
        // Logged-in users see all pages unlocked, guests get first 5 free
        locked: !isLoggedIn && p.page_number >= FREE_PREVIEW_PAGES,
      };
    });

    return NextResponse.json({
      id: book.id,
      title,
      cover_url,
      page_count,
      created_at: book.created_at,
      owner_name,
      story_title,
      pages, // All pages with locked status
      free_preview_count: FREE_PREVIEW_PAGES,
    });
  } catch (error) {
    console.error("[SHARE] Error fetching book:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
