import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateStoryScript, artStylePrompts } from "@/lib/openai";
import { checkTokens, deductTokens } from "@/lib/tokens";
import { validatePanelGroups } from "@/lib/types";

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
      // Regeneration flag - costs 1 token
      regenerate,
    } = body;

    // If regenerating, check and deduct 1 token
    if (regenerate) {
      const { hasEnough, balance } = await checkTokens(supabase, user.id, 1);
      if (!hasEnough) {
        return NextResponse.json(
          { error: "Insufficient tokens. You need 1 token to regenerate the script.", balance },
          { status: 402 }
        );
      }

      const result = await deductTokens(supabase, user.id, 1, "custom_book", undefined, "Script regeneration");
      if (!result.success) {
        return NextResponse.json(
          { error: result.message || "Failed to deduct token" },
          { status: 500 }
        );
      }
      console.log("[generate-script] Deducted 1 token for regeneration. New balance:", result.newBalance);
    }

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
    const result = await generateStoryScript({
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

    console.log("[generate-script] Generated", result.pages.length, "pages");
    if (result.panelGroups) {
      console.log("[generate-script] Comic book with", result.panelGroups.length, "physical pages");

      // Validate panel groupings for comic books
      const validation = validatePanelGroups(result.panelGroups, result.pages.length);
      if (!validation.valid) {
        console.error("[generate-script] Panel grouping validation failed:", validation.errors);
        // Log but don't fail - the AI might have made minor errors
        // The groupings should still be usable
      } else {
        console.log("[generate-script] Panel groupings validated successfully");
      }
    }

    if (result.characterCostumes) {
      console.log("[generate-script] Character costumes generated:", result.characterCostumes.length);
    }

    return NextResponse.json({
      success: true,
      pages: result.pages,
      // Include panel groupings for comic book style
      panelGroups: result.panelGroups,
      physicalPageCount: result.physicalPageCount,
      // Include character costumes for consistency
      characterCostumes: result.characterCostumes,
    });
  } catch (error) {
    console.error("[generate-script] Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to generate script" },
      { status: 500 }
    );
  }
}
