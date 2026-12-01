import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// POST /api/custom-story/upload-reference - Upload a reference image to storage
export async function POST(request: NextRequest) {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { imageBase64, name, displayName } = body as {
      imageBase64: string;
      name: string;
      displayName?: string;
    };

    if (!imageBase64) {
      return NextResponse.json({ error: "imageBase64 is required" }, { status: 400 });
    }

    // Parse base64 data URL
    const matches = imageBase64.match(/^data:([^;]+);base64,(.+)$/);
    if (!matches) {
      return NextResponse.json({ error: "Invalid base64 image format" }, { status: 400 });
    }

    const mimeType = matches[1];
    const fileBuffer = Buffer.from(matches[2], "base64");
    const fileExt = mimeType.split("/")[1] || "jpg";

    // Upload to Supabase Storage
    const fileName = `${user.id}/references/${crypto.randomUUID()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from("photos")
      .upload(fileName, fileBuffer, {
        contentType: mimeType,
        upsert: false,
      });

    if (uploadError) {
      console.error("[upload-reference] Upload error:", uploadError);
      return NextResponse.json({ error: "Failed to upload image" }, { status: 500 });
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage.from("photos").getPublicUrl(fileName);

    return NextResponse.json({
      success: true,
      url: publicUrl,
      name,
      displayName,
    });
  } catch (error) {
    console.error("[upload-reference] Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to upload image" },
      { status: 500 }
    );
  }
}
