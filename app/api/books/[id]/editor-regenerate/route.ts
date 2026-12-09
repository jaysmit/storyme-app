import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { PageStatus, PageVersion } from "@/lib/types";

/**
 * POST /api/books/[id]/editor-regenerate
 *
 * Initiates regeneration of a page with edit instructions.
 * Uses free edits first, then requires tokens.
 *
 * Body: { pageId: string, editInstructions?: string }
 *
 * Returns: { success, freeEditsRemaining, tokenCost, pageId }
 */
export async function POST(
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
    const { pageId, editInstructions, newReferenceImages } = body as {
      pageId: string;
      editInstructions?: string;
      newReferenceImages?: { id: string; url: string; name: string; displayName?: string }[];
    };

    if (!pageId) {
      return NextResponse.json(
        { error: "Missing pageId in request body" },
        { status: 400 }
      );
    }

    // Get the book and verify ownership
    const { data: book, error: fetchError } = await supabase
      .from("books")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (fetchError || !book) {
      return NextResponse.json({ error: "Book not found" }, { status: 404 });
    }

    // Get user tokens separately
    const { data: profile } = await supabase
      .from("profiles")
      .select("tokens, tokens_used")
      .eq("id", user.id)
      .single();

    // Only allow editing completed books
    if (!["completed", "purchased"].includes(book.status)) {
      return NextResponse.json(
        { error: "Can only edit completed books" },
        { status: 400 }
      );
    }

    // Check page exists
    const pageStatuses: PageStatus[] = book.page_statuses || [];
    const pageIndex = pageStatuses.findIndex((p) => p.pageId === pageId);

    if (pageIndex === -1) {
      return NextResponse.json(
        { error: `Page "${pageId}" not found` },
        { status: 404 }
      );
    }

    const pageStatus = pageStatuses[pageIndex];

    // Don't allow regenerating a page that's already generating
    if (pageStatus.status === "generating") {
      return NextResponse.json(
        { error: "Page is already being regenerated" },
        { status: 400 }
      );
    }

    // Determine cost: free edit or 1 token
    const freeEditsRemaining = book.free_edits_remaining ?? 0;
    const userTokens = profile?.tokens ?? 0;
    const isFreeEdit = freeEditsRemaining > 0;
    const tokenCost = isFreeEdit ? 0 : 1;

    // Check if user can afford it
    if (!isFreeEdit && userTokens < 1) {
      return NextResponse.json(
        {
          error: "Insufficient tokens",
          freeEditsRemaining: 0,
          tokensNeeded: 1,
          tokensAvailable: userTokens
        },
        { status: 402 }
      );
    }

    // Store current URL in versions before regenerating
    const currentUrl = pageStatus.url;
    const versions: PageVersion[] = pageStatus.versions || [];

    if (currentUrl) {
      // Add current to versions (keep max 5)
      versions.unshift({
        url: currentUrl,
        createdAt: new Date().toISOString(),
        editInstructions: undefined, // Previous version didn't have edit instructions
      });
      if (versions.length > 5) {
        versions.pop();
      }
    }

    // Reset page to pending with versions preserved
    pageStatuses[pageIndex] = {
      ...pageStatus,
      status: "pending",
      error: undefined,
      startedAt: undefined,
      completedAt: undefined,
      retryCount: (pageStatus.retryCount || 0) + 1,
      versions,
      // Store edit instructions in page status for the generator to use
      // We'll store in metadata since there's no field for this
    };

    // Build update object
    const updates: Record<string, unknown> = {
      page_statuses: pageStatuses,
      updated_at: new Date().toISOString(),
    };

    // Store edit instructions and new reference images in metadata for the generation to pick up
    const metadata = {
      ...(book.metadata || {}),
      pendingEditInstructions: { [pageId]: editInstructions },
      pendingNewReferenceImages: newReferenceImages && newReferenceImages.length > 0
        ? { [pageId]: newReferenceImages }
        : (book.metadata as Record<string, unknown>)?.pendingNewReferenceImages || {},
    };
    updates.metadata = metadata;

    // Deduct free edit or tokens
    if (isFreeEdit) {
      updates.free_edits_remaining = freeEditsRemaining - 1;
    }

    // Update book
    const { error: updateError } = await supabase
      .from("books")
      .update(updates)
      .eq("id", id);

    if (updateError) {
      throw new Error(`Failed to update book: ${updateError.message}`);
    }

    // If not free, deduct token from user
    if (!isFreeEdit) {
      const { error: tokenError } = await supabase
        .from("profiles")
        .update({
          tokens: userTokens - 1,
          tokens_used: (profile?.tokens_used ?? 0) + 1,
        })
        .eq("id", user.id);

      if (tokenError) {
        console.error("Failed to deduct token:", tokenError);
        // Don't fail the request, regeneration will still happen
      }
    }

    console.log(`[EDITOR] Page ${pageId} queued for regeneration. Free edit: ${isFreeEdit}, Remaining: ${isFreeEdit ? freeEditsRemaining - 1 : freeEditsRemaining}`);

    return NextResponse.json({
      success: true,
      pageId,
      freeEditsRemaining: isFreeEdit ? freeEditsRemaining - 1 : freeEditsRemaining,
      tokenCost,
      versionsCount: versions.length,
      message: isFreeEdit ? "Free edit used" : "Token deducted",
    });

  } catch (error) {
    console.error("Error in editor-regenerate:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}

/**
 * GET /api/books/[id]/editor-regenerate
 *
 * Get current edit state: free edits remaining, page statuses
 */
export async function GET(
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

  const { data: book, error } = await supabase
    .from("books")
    .select("id, status, free_edits_remaining, page_statuses, preview_pages, metadata, generation_config, personalized_pages, characters_snapshot")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (error || !book) {
    return NextResponse.json({ error: "Book not found" }, { status: 404 });
  }

  // Get user tokens separately
  const { data: profile } = await supabase
    .from("profiles")
    .select("tokens")
    .eq("id", user.id)
    .single();

  // Extract title from generation_config or metadata
  const generationConfig = book.generation_config as { bookId?: string } | null;
  const metadata = book.metadata as {
    title?: string;
    script?: { title?: string; pageNumber?: number; imageDescription?: string }[];
    isCustomStory?: boolean;
    referenceImages?: { id: string; displayName: string; url: string }[];
    pageReferenceImages?: Record<string, string[]>; // pageId -> array of ref IDs
  } | null;
  const title = metadata?.title || metadata?.script?.[0]?.title || generationConfig?.bookId || "Your Book";

  // For custom stories, extract reference images per page from script imageDescriptions
  let pageReferenceImages: Record<string, string[]> = metadata?.pageReferenceImages || {};
  const allReferenceImages = metadata?.referenceImages || [];

  // If not already computed, extract from script imageDescriptions
  if (metadata?.isCustomStory && metadata?.script && Object.keys(pageReferenceImages).length === 0) {
    metadata.script.forEach(page => {
      const pageId = page.pageNumber === 0 ? "cover" : `page-${page.pageNumber}`;
      const matches = page.imageDescription?.match(/#\d+/g) || [];
      if (matches.length > 0) {
        pageReferenceImages[pageId] = matches;
      }
    });
  }

  // Get personalized pages or extract from script for custom stories
  let personalizedPages = book.personalized_pages || [];

  // For custom stories without personalized_pages, extract from script
  if (metadata?.isCustomStory && metadata?.script && personalizedPages.length === 0) {
    personalizedPages = metadata.script
      .filter(page => page.pageNumber !== 0) // Exclude cover
      .map(page => ({
        page_number: page.pageNumber,
        story_text: (page as { storyText?: string }).storyText || "",
      }));
  }

  // Extract characters with caricatures for reference
  const charactersSnapshot = (book.characters_snapshot || []) as {
    id: string;
    name: string;
    generated_image_url?: string;
  }[];

  return NextResponse.json({
    bookId: book.id,
    status: book.status,
    freeEditsRemaining: book.free_edits_remaining ?? 0,
    userTokens: profile?.tokens ?? 0,
    title,
    pageStatuses: book.page_statuses || [],
    previewPages: book.preview_pages || [],
    isCustomStory: metadata?.isCustomStory || false,
    referenceImages: allReferenceImages,
    pageReferenceImages,
    personalizedPages,
    charactersSnapshot: charactersSnapshot.filter(c => c.generated_image_url), // Only include those with caricatures
  });
}
