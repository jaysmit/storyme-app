import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import sharp from "sharp";

// Cache watermarked images for 1 hour
const CACHE_MAX_AGE = 3600;

// Watermark settings
const WATERMARK_TEXT = "PREVIEW";
const WATERMARK_OPACITY = 0.3;
const PREVIEW_QUALITY = 40; // JPEG quality for previews (0-100)
const PREVIEW_MAX_WIDTH = 800; // Max width for preview images

interface PageData {
  page_number: number;
  url: string;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ bookId: string; pageNumber: string }> }
) {
  try {
    const { bookId, pageNumber } = await params;
    const pageNum = parseInt(pageNumber);

    if (isNaN(pageNum)) {
      return NextResponse.json({ error: "Invalid page number" }, { status: 400 });
    }

    const supabase = await createClient();

    // Get the book
    const { data: book, error: bookError } = await supabase
      .from("books")
      .select("id, user_id, status, preview_pages, purchased")
      .eq("id", bookId)
      .single();

    if (bookError || !book) {
      return NextResponse.json({ error: "Book not found" }, { status: 404 });
    }

    // Find the page
    const previewPages = (book.preview_pages || []) as PageData[];
    const page = previewPages.find((p) => p.page_number === pageNum);

    if (!page || !page.url) {
      return NextResponse.json({ error: "Page not found" }, { status: 404 });
    }

    // Check if user owns the book or has purchased it
    const { data: { user } } = await supabase.auth.getUser();
    const isOwner = user?.id === book.user_id;
    const isPurchased = book.purchased === true;

    // If purchased or owner, redirect to original image
    if (isPurchased || isOwner) {
      // For now, owners see full quality. Later can require purchase.
      // To require purchase even for owners, remove `isOwner` check
      return NextResponse.redirect(page.url);
    }

    // Check if we have a cached watermarked version
    const watermarkedPath = `watermarked/${bookId}/${pageNum}.jpg`;
    const { data: cachedUrl } = supabase.storage
      .from("previews")
      .getPublicUrl(watermarkedPath);

    // Try to fetch cached version
    const cacheCheck = await fetch(cachedUrl.publicUrl, { method: "HEAD" });
    if (cacheCheck.ok) {
      return NextResponse.redirect(cachedUrl.publicUrl);
    }

    // No cache - generate watermarked version
    console.log(`[preview-image] Generating watermark for book ${bookId} page ${pageNum}`);

    // Download original image
    const originalResponse = await fetch(page.url);
    if (!originalResponse.ok) {
      return NextResponse.json({ error: "Failed to fetch original image" }, { status: 500 });
    }

    const originalBuffer = Buffer.from(await originalResponse.arrayBuffer());

    // Get image dimensions
    const metadata = await sharp(originalBuffer).metadata();
    const width = metadata.width || 1024;
    const height = metadata.height || 1024;

    // Calculate preview dimensions (max 800px wide)
    const scale = Math.min(1, PREVIEW_MAX_WIDTH / width);
    const previewWidth = Math.round(width * scale);
    const previewHeight = Math.round(height * scale);

    // Create watermark SVG - diagonal repeating pattern
    const watermarkSvg = `
      <svg width="${previewWidth}" height="${previewHeight}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="watermark" patternUnits="userSpaceOnUse" width="300" height="200" patternTransform="rotate(-30)">
            <text x="20" y="100" font-family="Arial, sans-serif" font-size="32" font-weight="bold" fill="white" fill-opacity="${WATERMARK_OPACITY}">
              ${WATERMARK_TEXT}
            </text>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#watermark)"/>
      </svg>
    `;

    // Process image: resize, add watermark, reduce quality
    const watermarkedBuffer = await sharp(originalBuffer)
      .resize(previewWidth, previewHeight, { fit: "inside" })
      .composite([
        {
          input: Buffer.from(watermarkSvg),
          top: 0,
          left: 0,
        },
      ])
      .jpeg({ quality: PREVIEW_QUALITY })
      .toBuffer();

    // Cache the watermarked version
    const { error: uploadError } = await supabase.storage
      .from("previews")
      .upload(watermarkedPath, watermarkedBuffer, {
        contentType: "image/jpeg",
        upsert: true,
      });

    if (uploadError) {
      console.warn(`[preview-image] Failed to cache watermarked image:`, uploadError);
    }

    // Return the watermarked image
    return new NextResponse(watermarkedBuffer, {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": `public, max-age=${CACHE_MAX_AGE}`,
      },
    });
  } catch (error) {
    console.error("[preview-image] Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to process image" },
      { status: 500 }
    );
  }
}
