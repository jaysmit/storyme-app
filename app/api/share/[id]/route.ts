import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";

/**
 * GET /api/share/[id]
 * Get public book info for social sharing
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = createServiceClient();

    // Get book with owner info
    const { data: book, error } = await supabase
      .from("books")
      .select(`
        id,
        title,
        status,
        created_at,
        preview_pages,
        generation_config,
        user_id,
        profiles!books_user_id_fkey (
          name
        )
      `)
      .eq("id", id)
      .single();

    if (error || !book) {
      return NextResponse.json({ error: "Book not found" }, { status: 404 });
    }

    // Only allow sharing completed books
    if (book.status !== "completed") {
      return NextResponse.json({ error: "Book not ready for sharing" }, { status: 404 });
    }

    // Extract cover URL from preview_pages
    const previewPages = book.preview_pages as Array<{ page_number: number; url: string }> | null;
    const coverPage = previewPages?.find(p => p.page_number === 0);
    const cover_url = coverPage?.url || null;

    // Get page count from generation_config
    const generationConfig = book.generation_config as { pageCount?: number } | null;
    const page_count = generationConfig?.pageCount || previewPages?.length || 0;

    // Get story title if it's a template book
    let story_title: string | undefined;
    const blueprintId = (book.generation_config as { blueprintId?: string } | null)?.blueprintId;
    if (blueprintId && !blueprintId.startsWith("custom-")) {
      const { data: story } = await supabase
        .from("stories")
        .select("title")
        .eq("slug", blueprintId)
        .maybeSingle();
      story_title = story?.title;
    }

    // Get owner name
    const profiles = book.profiles as { name?: string } | null;
    const owner_name = profiles?.name || "A Fable & Me Creator";

    return NextResponse.json({
      id: book.id,
      title: book.title,
      cover_url,
      page_count,
      created_at: book.created_at,
      owner_name,
      story_title,
    });
  } catch (error) {
    console.error("[SHARE] Error fetching book:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
