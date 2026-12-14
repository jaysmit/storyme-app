import { NextRequest, NextResponse } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";

interface CastShare {
  id: string;
  character_name: string;
  character_index: number;
  share_code: string;
  discount_code: string | null;
  created_at: string;
  view_count: number;
}

interface CharacterSnapshot {
  id: string;
  name: string;
  generated_image_url?: string;
}

/**
 * GET /api/books/[id]/cast-links
 * Get or create cast share links for all characters in a book
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: bookId } = await params;

    // Verify user owns this book
    const userSupabase = await createClient();
    const {
      data: { user },
    } = await userSupabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServiceClient();

    // Get book with characters snapshot
    const { data: book, error: bookError } = await supabase
      .from("books")
      .select("id, user_id, characters_snapshot, metadata, status")
      .eq("id", bookId)
      .single();

    if (bookError || !book) {
      return NextResponse.json({ error: "Book not found" }, { status: 404 });
    }

    if (book.user_id !== user.id) {
      return NextResponse.json({ error: "Not authorized" }, { status: 403 });
    }

    // Get characters from snapshot
    const characters = (book.characters_snapshot || []) as CharacterSnapshot[];
    if (characters.length === 0) {
      return NextResponse.json({ error: "No characters in book" }, { status: 400 });
    }

    // Get existing cast shares for this book
    const { data: existingShares } = await supabase
      .from("cast_shares")
      .select("*")
      .eq("book_id", bookId);

    const sharesByIndex = new Map<number, CastShare>();
    for (const share of existingShares || []) {
      sharesByIndex.set(share.character_index, share as CastShare);
    }

    // Create missing shares
    const sharesToCreate: Array<{
      book_id: string;
      character_name: string;
      character_index: number;
      share_code: string;
      discount_code: string | null;
    }> = [];

    for (let i = 0; i < characters.length; i++) {
      if (!sharesByIndex.has(i)) {
        // Generate share code (will be replaced by DB function)
        const tempCode = generateShareCode();
        sharesToCreate.push({
          book_id: bookId,
          character_name: characters[i].name,
          character_index: i,
          share_code: tempCode,
          discount_code: `CAST30-${tempCode}`, // 30% off code
        });
      }
    }

    if (sharesToCreate.length > 0) {
      const { data: newShares, error: insertError } = await supabase
        .from("cast_shares")
        .insert(sharesToCreate)
        .select();

      if (insertError) {
        console.error("[CAST-LINKS] Failed to create shares:", insertError);
        return NextResponse.json(
          { error: "Failed to create share links" },
          { status: 500 }
        );
      }

      // Add new shares to map
      for (const share of newShares || []) {
        sharesByIndex.set(share.character_index, share as CastShare);
      }
    }

    // Build response with all character shares
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://fableandme.com";
    const castLinks = characters.map((char, index) => {
      const share = sharesByIndex.get(index);
      return {
        characterName: char.name,
        characterIndex: index,
        characterImageUrl: char.generated_image_url || null,
        shareCode: share?.share_code || null,
        shareUrl: share ? `${appUrl}/share/${bookId}?cast=${share.share_code}` : null,
        discountCode: share?.discount_code || null,
        viewCount: share?.view_count || 0,
        createdAt: share?.created_at || null,
      };
    });

    // Get book title from metadata
    const metadata = book.metadata as { bookTitle?: string } | null;
    const bookTitle = metadata?.bookTitle || "A Magical Storybook";

    return NextResponse.json({
      bookId,
      bookTitle,
      bookStatus: book.status,
      characters: castLinks,
    });
  } catch (error) {
    console.error("[CAST-LINKS] Error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

/**
 * POST /api/books/[id]/cast-links
 * Track a cast share view (called when someone visits a cast share link)
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: bookId } = await params;
    const body = await request.json();
    const { shareCode, visitorFingerprint } = body;

    if (!shareCode) {
      return NextResponse.json({ error: "Share code required" }, { status: 400 });
    }

    const supabase = createServiceClient();

    // Find the cast share
    const { data: castShare, error: shareError } = await supabase
      .from("cast_shares")
      .select("id, book_id, character_name, discount_code")
      .eq("share_code", shareCode.toUpperCase())
      .single();

    if (shareError || !castShare) {
      return NextResponse.json({ error: "Share not found" }, { status: 404 });
    }

    // Verify book matches
    if (castShare.book_id !== bookId) {
      return NextResponse.json({ error: "Invalid share" }, { status: 400 });
    }

    // Increment view count
    await supabase
      .from("cast_shares")
      .update({
        view_count: (await supabase.rpc("increment_cast_view", { share_id: castShare.id })) || 1,
        last_viewed_at: new Date().toISOString(),
      })
      .eq("id", castShare.id);

    // Also just do a simple increment since RPC might not exist yet
    const { data: currentShare } = await supabase
      .from("cast_shares")
      .select("view_count")
      .eq("id", castShare.id)
      .single();

    await supabase
      .from("cast_shares")
      .update({
        view_count: (currentShare?.view_count || 0) + 1,
        last_viewed_at: new Date().toISOString(),
      })
      .eq("id", castShare.id);

    // Log the view in analytics
    await supabase.from("share_page_views").insert({
      book_id: bookId,
      source: "cast_share",
      cast_share_id: castShare.id,
      visitor_fingerprint: visitorFingerprint || null,
      user_agent: request.headers.get("user-agent") || null,
      referrer: request.headers.get("referer") || null,
    });

    return NextResponse.json({
      success: true,
      characterName: castShare.character_name,
      discountCode: castShare.discount_code,
    });
  } catch (error) {
    console.error("[CAST-LINKS] POST Error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

/**
 * Generate a random share code (fallback if DB function not available)
 */
function generateShareCode(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}
