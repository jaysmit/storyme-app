import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateStoryScript, artStylePrompts } from "@/lib/openai";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      title,
      description,
      pageCount,
      artStyle,
      characterIds,
      letAIDecideTitle,
      // Reference images mentioned in description
      referenceImages,
      crewReferences,
      // New enhanced parameters
      textLength,
      readingAge,
      writingStyle,
      customWritingStyle,
      toneMood,
      lessonMoral,
      includeDialogue,
      avoidTopics,
    } = body;

    // Validate required fields (title is optional if AI decides)
    if ((!title && !letAIDecideTitle) || !pageCount || !artStyle) {
      return NextResponse.json(
        { error: "Missing required fields: title (or letAIDecideTitle), pageCount, artStyle" },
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
        // Preserve order from characterIds
        characters = characterIds
          .map((id: string) => chars.find(c => c.id === id))
          .filter(Boolean)
          .map((c: { name: string; physical_description?: string }) => ({
            name: c.name,
            description: c.physical_description || undefined,
          }));
      }
    }

    // Get the art style name for the prompt
    const artStyleName = artStyle === "custom"
      ? "Custom style"
      : artStylePrompts[artStyle]
        ? artStyle.charAt(0).toUpperCase() + artStyle.slice(1)
        : artStyle;

    // Determine the title to use
    const effectiveTitle = letAIDecideTitle
      ? `[AI will create an engaging title based on: ${description || `A story featuring ${characters.map(c => c.name).join(", ")}`}]`
      : title;

    console.log("[generate-script] Generating script:", {
      title: effectiveTitle,
      letAIDecideTitle,
      pageCount,
      artStyle: artStyleName,
      characterCount: characters.length,
      referenceImageCount: referenceImages?.length || 0,
      crewReferenceCount: crewReferences?.length || 0,
      textLength,
      readingAge,
      writingStyle,
    });

    // Generate the script using OpenAI
    const pages = await generateStoryScript({
      title: letAIDecideTitle ? "" : title, // Empty title tells the function to let AI decide
      description: description || `A story featuring ${characters.map(c => c.name).join(", ")}`,
      pageCount,
      artStyle: artStyleName,
      characters,
      letAIDecideTitle,
      // Reference images mentioned in description
      referenceImages: referenceImages || [],
      crewReferences: crewReferences || [],
      // New enhanced parameters
      textLength,
      readingAge,
      writingStyle,
      customWritingStyle,
      toneMood,
      lessonMoral,
      includeDialogue,
      avoidTopics,
    });

    console.log("[generate-script] Generated", pages.length, "pages");

    return NextResponse.json({
      success: true,
      pages,
    });
  } catch (error) {
    console.error("[generate-script] Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to generate script" },
      { status: 500 }
    );
  }
}
