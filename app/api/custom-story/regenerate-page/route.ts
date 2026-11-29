import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { regenerateScriptPage, artStylePrompts } from "@/lib/openai";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { currentPage, feedback, bookTitle, artStyle, characterIds } = body;

    // Validate required fields
    if (!currentPage || !feedback || !bookTitle || !artStyle) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Fetch character details
    let characters: { name: string; description?: string }[] = [];
    if (characterIds && characterIds.length > 0) {
      const { data: chars } = await supabase
        .from("characters")
        .select("id, name, physical_description")
        .in("id", characterIds);

      if (chars) {
        characters = characterIds
          .map((id: string) => chars.find(c => c.id === id))
          .filter(Boolean)
          .map((c: { name: string; physical_description?: string }) => ({
            name: c.name,
            description: c.physical_description || undefined,
          }));
      }
    }

    // Get the art style name
    const artStyleName = artStyle === "custom"
      ? "Custom style"
      : artStylePrompts[artStyle]
        ? artStyle.charAt(0).toUpperCase() + artStyle.slice(1)
        : artStyle;

    console.log("[regenerate-page] Regenerating page", currentPage.pageNumber, "with feedback:", feedback);

    // Regenerate the page
    const updatedPage = await regenerateScriptPage({
      currentPage,
      feedback,
      bookTitle,
      artStyle: artStyleName,
      characters,
    });

    console.log("[regenerate-page] Page updated successfully");

    return NextResponse.json({
      success: true,
      page: updatedPage,
    });
  } catch (error) {
    console.error("[regenerate-page] Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to regenerate page" },
      { status: 500 }
    );
  }
}
