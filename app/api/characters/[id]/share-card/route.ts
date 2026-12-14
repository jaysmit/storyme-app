import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { generateSimpleShareCard } from "@/lib/share-cards";

interface CharacterSnapshot {
  id: string;
  name: string;
  generated_image_url?: string;
}

/**
 * GET /api/characters/[id]/share-card
 * Generate or retrieve a share card for a character
 *
 * Query params:
 * - bookId: Required - the book this character is in
 * - shareCode: Optional - the cast share code for QR
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: characterId } = await params;
    const { searchParams } = new URL(request.url);
    const bookId = searchParams.get("bookId");
    const shareCode = searchParams.get("shareCode");

    if (!bookId) {
      return NextResponse.json(
        { error: "bookId is required" },
        { status: 400 }
      );
    }

    const supabase = createServiceClient();

    // Get the book with characters snapshot
    const { data: book, error: bookError } = await supabase
      .from("books")
      .select("id, characters_snapshot, metadata")
      .eq("id", bookId)
      .single();

    if (bookError || !book) {
      return NextResponse.json({ error: "Book not found" }, { status: 404 });
    }

    // Find the character in the snapshot
    const characters = (book.characters_snapshot || []) as CharacterSnapshot[];
    const character = characters.find((c) => c.id === characterId);

    if (!character) {
      return NextResponse.json(
        { error: "Character not found in book" },
        { status: 404 }
      );
    }

    if (!character.generated_image_url) {
      return NextResponse.json(
        { error: "Character has no generated image" },
        { status: 400 }
      );
    }

    // Check if we have a cached share card in storage
    const cacheKey = `share-cards/${bookId}/${characterId}.png`;

    const { data: existingFile } = await supabase.storage
      .from("books")
      .download(cacheKey);

    if (existingFile) {
      // Return cached version
      const buffer = new Uint8Array(await existingFile.arrayBuffer());
      return new NextResponse(buffer, {
        headers: {
          "Content-Type": "image/png",
          "Cache-Control": "public, max-age=86400", // 24 hours
        },
      });
    }

    // Generate the share card
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://fableandme.com";
    const shareUrl = shareCode
      ? `${appUrl}/share/${bookId}?cast=${shareCode}`
      : `${appUrl}/share/${bookId}`;

    const metadata = book.metadata as { bookTitle?: string } | null;
    const bookTitle = metadata?.bookTitle || "A Magical Storybook";

    const { buffer, contentType } = await generateSimpleShareCard({
      characterImageUrl: character.generated_image_url,
      characterName: character.name,
      bookTitle,
      shareUrl,
      tagline: "I'm in a storybook!",
    });

    // Try to cache in storage (non-blocking)
    supabase.storage
      .from("books")
      .upload(cacheKey, buffer, {
        contentType,
        cacheControl: "86400",
        upsert: true,
      })
      .catch((err) => {
        console.error("[SHARE-CARD] Failed to cache:", err);
      });

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=3600", // 1 hour for uncached
      },
    });
  } catch (error) {
    console.error("[SHARE-CARD] Error:", error);
    return NextResponse.json(
      { error: "Failed to generate share card" },
      { status: 500 }
    );
  }
}
