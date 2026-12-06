import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * POST /api/books/[id]/feedback
 * Submit feedback for a completed book
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: bookId } = await params;

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const { rating, comment } = await request.json();

    // Validate rating
    if (typeof rating !== "number" || rating < 1 || rating > 5) {
      return NextResponse.json({ error: "Rating must be 1-5" }, { status: 400 });
    }

    // Verify user owns the book
    const { data: book, error: bookError } = await supabase
      .from("books")
      .select("user_id")
      .eq("id", bookId)
      .single();

    if (bookError || !book) {
      return NextResponse.json({ error: "Book not found" }, { status: 404 });
    }

    if (book.user_id !== user.id) {
      return NextResponse.json({ error: "Not your book" }, { status: 403 });
    }

    // Store feedback in book metadata
    const { error: updateError } = await supabase
      .from("books")
      .update({
        metadata: {
          feedback: {
            rating,
            comment: comment || null,
            submitted_at: new Date().toISOString(),
          },
        },
      })
      .eq("id", bookId);

    if (updateError) {
      console.error("[FEEDBACK] Failed to save:", updateError);
      return NextResponse.json({ error: "Failed to save feedback" }, { status: 500 });
    }

    console.log(`[FEEDBACK] Book ${bookId} rated ${rating}/5`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[FEEDBACK] Error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

/**
 * GET /api/books/[id]/feedback
 * Get feedback for a book
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: bookId } = await params;

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const { data: book, error } = await supabase
      .from("books")
      .select("user_id, metadata")
      .eq("id", bookId)
      .single();

    if (error || !book) {
      return NextResponse.json({ error: "Book not found" }, { status: 404 });
    }

    if (book.user_id !== user.id) {
      return NextResponse.json({ error: "Not your book" }, { status: 403 });
    }

    const feedback = (book.metadata as { feedback?: { rating: number; comment?: string; submitted_at: string } })?.feedback;

    return NextResponse.json({ feedback: feedback || null });
  } catch (error) {
    console.error("[FEEDBACK] Error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
