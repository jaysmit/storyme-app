import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

interface PersonalizedPage {
  page_number: number;
  story_text: string;
}

/**
 * POST /api/books/[id]/update-text
 *
 * Update the story text for a specific page.
 * This is free (no token cost) as it doesn't involve image generation.
 *
 * Body: { pageNumber: number, text: string }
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
    const { pageNumber, text } = body;

    if (pageNumber === undefined || pageNumber === null) {
      return NextResponse.json(
        { error: "Missing pageNumber in request body" },
        { status: 400 }
      );
    }

    if (typeof text !== "string") {
      return NextResponse.json(
        { error: "Missing or invalid text in request body" },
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

    // Update personalized_pages
    const personalizedPages: PersonalizedPage[] = book.personalized_pages || [];

    // Find existing page or add new one
    const existingIndex = personalizedPages.findIndex(p => p.page_number === pageNumber);

    if (existingIndex >= 0) {
      personalizedPages[existingIndex] = { page_number: pageNumber, story_text: text };
    } else {
      personalizedPages.push({ page_number: pageNumber, story_text: text });
    }

    // Sort by page number
    personalizedPages.sort((a, b) => a.page_number - b.page_number);

    // Update book
    const { error: updateError } = await supabase
      .from("books")
      .update({
        personalized_pages: personalizedPages,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (updateError) {
      throw new Error(`Failed to update book: ${updateError.message}`);
    }

    console.log(`[update-text] Updated page ${pageNumber} text for book ${id}`);

    return NextResponse.json({
      success: true,
      pageNumber,
      personalizedPages,
    });
  } catch (error) {
    console.error("Error updating text:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
