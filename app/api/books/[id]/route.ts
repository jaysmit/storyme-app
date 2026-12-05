import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// GET /api/books/[id] - Get a single book
// If owner: returns full book data
// If not owner/not logged in: returns preview (limited pages, watermarked)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  try {
    // First, try to get the book without user filter to check if it exists
    const { data: book, error } = await supabase
      .from("books")
      .select("*")
      .eq("id", id)
      .single();

    if (error || !book) {
      return NextResponse.json({ error: "Book not found" }, { status: 404 });
    }

    // Check if the current user is the owner
    const isOwner = user && book.user_id === user.id;

    // If owner, return full book
    if (isOwner) {
      return NextResponse.json({ book, isOwner: true });
    }

    // For non-owners: return limited preview data
    // Show all pages but only first 5 are viewable (rest are locked/thumbnail only)
    const PREVIEW_LIMIT = 5;
    const allPages = book.preview_pages || [];

    // Get story title from metadata
    interface ScriptPage {
      pageNumber: number;
      title: string;
      storyText: string;
    }
    const metadata = book.metadata as {
      bookTitle?: string;
      storySlug?: string;
      isCustomStory?: boolean;
      script?: ScriptPage[];
    } | null;
    const isCustomStory = metadata?.isCustomStory || false;

    // For custom stories, merge story text from script into pages
    const viewablePages = allPages.slice(0, PREVIEW_LIMIT).map((p: { page_number: number; url: string; title?: string }) => {
      let storyText: string | undefined;

      // Try to get story text from personalized_pages first
      const personalizedPage = (book.personalized_pages || []).find(
        (pp: { page_number: number; story_text?: string }) => pp.page_number === p.page_number
      );
      if (personalizedPage?.story_text) {
        storyText = personalizedPage.story_text;
      }
      // For custom stories, get from script in metadata
      else if (isCustomStory && metadata?.script) {
        const scriptPage = metadata.script.find((sp) => sp.pageNumber === p.page_number);
        if (scriptPage?.storyText) {
          storyText = scriptPage.storyText;
        }
      }

      return {
        page_number: p.page_number,
        url: p.url,
        title: p.title || `Page ${p.page_number}`,
        story_text: storyText,
      };
    });

    // Create thumbnail-only versions for locked pages (just URL and page number, no full image access)
    const lockedPageThumbnails = allPages.slice(PREVIEW_LIMIT).map((p: { page_number: number; url: string; title?: string }) => ({
      page_number: p.page_number,
      url: p.url, // Will be watermarked/low-res via preview API
      title: p.title || `Page ${p.page_number}`,
      locked: true,
    }));

    // Limited personalized pages (only for viewable pages)
    const personalizedPages = (book.personalized_pages || [])
      .filter((p: { page_number: number }) => viewablePages.some((pp: { page_number: number }) => pp.page_number === p.page_number));

    // Create a sanitized preview version
    const previewBook = {
      id: book.id,
      status: book.status,
      preview_pages: viewablePages,
      locked_pages: lockedPageThumbnails, // Additional pages shown as locked thumbnails
      personalized_pages: personalizedPages,
      text_overlays: book.text_overlays,
      metadata: {
        storySlug: metadata?.storySlug,
        bookTitle: metadata?.bookTitle,
        isCustomStory,
      },
      created_at: book.created_at,
      purchased: false, // Always false for non-owners to show watermarks
      // Don't include: user_id, characters_snapshot, generation_config, page_statuses
    };

    return NextResponse.json({
      book: previewBook,
      isOwner: false,
      isPreview: true,
      totalPages: allPages.length,
      previewLimit: PREVIEW_LIMIT,
    });
  } catch (error) {
    console.error("Book fetch error:", error);
    return NextResponse.json({ error: "Book not found" }, { status: 404 });
  }
}

// PATCH /api/books/[id] - Update book
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { status, preview_pages, text_overlays, personalized_pages } = body;

    const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (status) updateData.status = status;
    if (preview_pages) updateData.preview_pages = preview_pages;
    if (text_overlays !== undefined) updateData.text_overlays = text_overlays;
    if (personalized_pages !== undefined) updateData.personalized_pages = personalized_pages;

    const { data: book, error } = await supabase
      .from("books")
      .update(updateData)
      .eq("id", id)
      .eq("user_id", user.id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: "Failed to update book" }, { status: 500 });
    }

    return NextResponse.json({ book });
  } catch (error) {
    console.error("Book update error:", error);
    return NextResponse.json({ error: "Failed to update book" }, { status: 500 });
  }
}

// DELETE /api/books/[id] - Delete book
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { error } = await supabase
      .from("books")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      return NextResponse.json({ error: "Failed to delete book" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Book delete error:", error);
    return NextResponse.json({ error: "Failed to delete book" }, { status: 500 });
  }
}
