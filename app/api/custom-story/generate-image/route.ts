import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getOpenAI, artStylePrompts } from "@/lib/openai";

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
      pageNumber,
      title,
      imageDescription,
      storyText,
      artStyle,
      customStyleDescription,
      characterIds,
      bookTitle,
    } = body;

    // Validate required fields
    if (typeof pageNumber !== "number" || !imageDescription || !artStyle) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Fetch character details for the prompt
    let characterDescriptions: string[] = [];
    if (characterIds && characterIds.length > 0) {
      const { data: chars } = await supabase
        .from("characters")
        .select("id, name, physical_description, identity_profile")
        .in("id", characterIds);

      if (chars) {
        // Preserve order from characterIds
        characterDescriptions = characterIds
          .map((id: string) => chars.find(c => c.id === id))
          .filter(Boolean)
          .map((c: { name: string; physical_description?: string; identity_profile?: Record<string, unknown> }) => {
            const desc = c.physical_description || "";
            const profile = c.identity_profile as Record<string, string> | undefined;
            const details = profile
              ? `${c.name}: ${profile.hair_color || ""} hair, ${profile.eye_color || ""} eyes, ${profile.skin_tone || ""} skin. ${desc}`
              : `${c.name}: ${desc}`;
            return details;
          });
      }
    }

    // Build the art style prompt
    let stylePrompt = artStylePrompts[artStyle] || artStylePrompts.glow;
    if (artStyle === "custom" && customStyleDescription) {
      stylePrompt = customStyleDescription;
    }

    // Build the full prompt
    const isCover = pageNumber === 0;
    const characterSection = characterDescriptions.length > 0
      ? `\n\nCHARACTERS IN THIS SCENE:\n${characterDescriptions.join("\n")}`
      : "";

    const prompt = isCover
      ? `Create a children's book cover illustration.

TITLE: "${bookTitle || title}"

SCENE DESCRIPTION:
${imageDescription}
${characterSection}

ART STYLE: ${stylePrompt}

REQUIREMENTS:
- Display the book title "${bookTitle || title}" prominently at the top of the image
- Feature the main characters in an exciting, inviting pose
- Use warm, friendly colors suitable for ages 4-10
- Create a sense of wonder and adventure
- High quality, professional children's book cover illustration`
      : `Create a children's book illustration for page ${pageNumber}.

SCENE DESCRIPTION:
${imageDescription}
${characterSection}

STORY TEXT: "${storyText || ""}"

ART STYLE: ${stylePrompt}

REQUIREMENTS:
- Illustrate the scene exactly as described
- Maintain character consistency with their descriptions
- Use warm, friendly colors suitable for ages 4-10
- Create an engaging, story-driven illustration
- High quality children's picture book illustration`;

    console.log("[generate-image] Generating image for page", pageNumber);
    console.log("[generate-image] Prompt:", prompt.slice(0, 500) + "...");

    const openai = getOpenAI();

    const response = await openai.images.generate({
      model: "gpt-image-2.5-sunburst",
      prompt,
      n: 1,
      size: isCover ? "1024x1024" : "1536x1024", // Square for cover, landscape for pages
      quality: "high",
      output_format: "jpeg",
    });

    const imageData = response.data?.[0];
    let imageUrl: string | null = null;

    // Handle both b64_json and url responses
    if (imageData?.b64_json) {
      // Convert base64 to data URL for display
      imageUrl = `data:image/jpeg;base64,${imageData.b64_json}`;
    } else if (imageData?.url) {
      imageUrl = imageData.url;
    }

    if (!imageUrl) {
      throw new Error("No image data returned from OpenAI");
    }

    console.log("[generate-image] Image generated successfully for page", pageNumber);

    return NextResponse.json({
      success: true,
      pageNumber,
      imageUrl,
    });
  } catch (error) {
    console.error("[generate-image] Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to generate image" },
      { status: 500 }
    );
  }
}
