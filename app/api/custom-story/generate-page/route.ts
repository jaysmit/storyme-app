import { NextRequest, NextResponse } from "next/server";
import { waitUntil } from "@vercel/functions";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { getOpenAI, artStylePrompts } from "@/lib/openai";
import { GENERATION_CONFIG, type PageStatus, type CharacterSnapshot, type ComicPanelGroup } from "@/lib/types";
import { IMAGE_GENERATION_CONFIG, getPageImageSize, getGenerationModel } from "@/lib/generation-config";
import { generateWorkerId, generateGenerationId, calculatePagesToTrigger } from "@/lib/generation-manager";
import { startGenerationLog, completeGenerationLog, failGenerationLog } from "@/lib/generation-logs";
import { checkSpendingAllowed, checkAndSendSpendingAlert } from "@/lib/spending-check";
import { sendBookCompletionEmail, isEmailConfigured } from "@/lib/email";
import { getDefaultHeightFromAge } from "@/lib/book-blueprints";
import { downloadImage, type ProcessedImage } from "@/lib/image-processing";
import { isComicBookStyle, buildComicPanelPrompt } from "@/lib/art-styles";

interface ScriptPage {
  pageNumber: number;
  title: string;
  imageDescription: string;
  storyText: string;
}

// Art style data with comprehensive prompts
interface ArtStyleData {
  id: string;
  display_name: string;
  master_style_prompt: string;
  negative_prompt: string;
  character_design?: string;
  rendering?: string;
  colour_palette?: string;
  lighting?: string;
  environment_design?: string;
  reference_image_url: string;
}

interface ReferenceImage {
  id: string;
  url: string;
  name: string;
  displayName?: string;
}

// Character costume for consistency across comic book pages
interface CharacterCostume {
  name: string;
  costume: string;
}

interface CustomBookMetadata {
  isCustomStory: true;
  bookTitle: string;
  artStyle: string;
  artStyleData?: ArtStyleData;
  customStyleDescription?: string;
  storyDescription?: string;
  script: ScriptPage[];
  referenceImages: ReferenceImage[];
  characterIds: string[];
  // Editor additions
  pendingEditInstructions?: Record<string, string>;
  pendingNewReferenceImages?: Record<string, ReferenceImage[]>;
  // Comic book panel groupings
  panelGroups?: ComicPanelGroup[];
  physicalPageCount?: number;
  // Character costumes for consistency
  characterCostumes?: CharacterCostume[];
}

/**
 * Get height description based on age and optional explicit height
 * Matches the logic in lib/book-blueprints.ts
 */
function getHeightDescription(age: number | null | undefined, height_cm: number | null | undefined): string {
  // Use provided height if available
  if (height_cm) {
    if (height_cm < 100) return `toddler height (${height_cm}cm)`;
    if (height_cm < 120) return `small child height (${height_cm}cm)`;
    if (height_cm < 140) return `child height (${height_cm}cm)`;
    if (height_cm < 160) return `teen height (${height_cm}cm)`;
    if (height_cm < 175) return `average adult height (${height_cm}cm)`;
    return `tall adult height (${height_cm}cm)`;
  }

  // Estimate from age
  if (age === null || age === undefined) return "adult height (~170cm)";
  if (age < 3) return "toddler height (~90cm)";
  if (age < 6) return "small child height (~110cm)";
  if (age < 10) return "child height (~130cm)";
  if (age < 14) return "tween height (~150cm)";
  if (age < 18) return "teen height (~165cm)";
  return "adult height (~170cm)";
}

/**
 * Get age category for emphatic instructions
 */
function getAgeCategory(age: number | null | undefined): string {
  if (age === null || age === undefined) return "ADULT";
  if (age < 6) return "YOUNG CHILD";
  if (age < 12) return "CHILD";
  if (age < 18) return "TEENAGER";
  return "ADULT";
}

/**
 * Build comprehensive character description with identity profile, height, and costume
 */
function buildCharacterDescription(
  character: CharacterSnapshot,
  index: number,
  costume?: string
): string {
  const profile = character.identity_profile;
  const age = character.age;
  const height = character.height_cm || getDefaultHeightFromAge(age);
  const heightDesc = getHeightDescription(age, height);
  const ageCategory = getAgeCategory(age);

  let description = `**CHARACTER ${index + 1}: "${character.name}"**\n`;

  // Age and height - CRITICAL
  description += `  - Age: ${age !== null && age !== undefined ? `${age} years old` : "adult"}\n`;
  description += `  - Age Category: ${ageCategory}\n`;
  description += `  - Height: ${heightDesc.toUpperCase()}\n`;

  // Identity profile
  if (profile) {
    if (profile.hair?.color || profile.hair?.style) {
      description += `  - Hair: ${profile.hair.color || ""} ${profile.hair.style || ""}\n`;
    }
    if (profile.eyes?.color) {
      description += `  - Eyes: ${profile.eyes.color}\n`;
    }
    if (profile.skinTone) {
      description += `  - Skin tone: ${profile.skinTone}\n`;
    }
  }

  // Costume - CRITICAL FOR CONSISTENCY
  if (costume) {
    description += `  - Costume/Outfit: ${costume}\n`;
    description += `\n  ⚠️ COSTUME CONSISTENCY: "${character.name}" MUST wear this exact outfit on EVERY page: ${costume}\n`;
  }

  // Emphatic height warning
  if (age !== null && age !== undefined) {
    if (age < 10) {
      description += `\n  ⚠️ CRITICAL: "${character.name}" is a ${age}-year-old ${ageCategory}. `;
      description += `Draw them SHORT like a child (${heightDesc}), NOT adult-sized!\n`;
    } else if (age >= 18) {
      description += `\n  ⚠️ CRITICAL: "${character.name}" is an ${ageCategory}. `;
      description += `Draw them TALL like an adult (${heightDesc}), NOT child-sized!\n`;
    }
  }

  return description;
}

// POST /api/custom-story/generate-page - Generate a single page for a custom story book
export async function POST(request: NextRequest) {
  const startTime = Date.now();
  let logId: string | undefined;

  try {
    const body = await request.json();
    const { bookId, pageId, pageNumber, workerId: providedWorkerId, internalSecret, editInstructions } = body;

    if (!bookId || pageId === undefined) {
      return NextResponse.json(
        { error: "Missing bookId or pageId" },
        { status: 400 }
      );
    }

    // For internal calls, use service client; otherwise require user auth
    let supabase;
    let userId: string;

    if (internalSecret === process.env.CRON_SECRET) {
      supabase = createServiceClient();
      // Get user from book
      const { data: bookCheck } = await supabase
        .from("books")
        .select("user_id")
        .eq("id", bookId)
        .single();
      if (!bookCheck) {
        return NextResponse.json({ error: "Book not found" }, { status: 404 });
      }
      userId = bookCheck.user_id;
    } else {
      supabase = await createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      userId = user.id;
    }

    const workerId = providedWorkerId || generateWorkerId();
    const generationId = generateGenerationId();

    console.log(`[custom-story/generate-page] Starting page ${pageId} for book ${bookId.substring(0, 8)}... (worker: ${workerId})`);

    // Get the book
    const { data: book, error: fetchError } = await supabase
      .from("books")
      .select("*")
      .eq("id", bookId)
      .single();

    if (fetchError || !book) {
      console.error("[custom-story/generate-page] Book not found:", fetchError);
      return NextResponse.json({ error: "Book not found" }, { status: 404 });
    }

    // Verify it's a custom story
    const metadata = book.metadata as CustomBookMetadata;
    if (!metadata?.isCustomStory) {
      return NextResponse.json(
        { error: "Not a custom story book" },
        { status: 400 }
      );
    }

    // Check spending controls (kill switch + daily cap)
    const spendingCheck = await checkSpendingAllowed();
    if (!spendingCheck.allowed) {
      console.log(`[SPENDING] Custom page generation blocked: ${spendingCheck.reason}`);
      return NextResponse.json(
        { error: spendingCheck.reason, spendingBlocked: true },
        { status: 503 }
      );
    }

    // Find the page status
    const pageStatuses = (book.page_statuses || []) as PageStatus[];
    const pageStatus = pageStatuses.find((p) => p.pageId === pageId);

    if (!pageStatus) {
      return NextResponse.json(
        { error: `Page ${pageId} not found in book` },
        { status: 404 }
      );
    }

    // Check if already completed (unless edit instructions provided for regeneration)
    if (pageStatus.status === "completed" && pageStatus.url && !editInstructions) {
      console.log(`[custom-story/generate-page] Page ${pageId} already completed, skipping`);
      return NextResponse.json({
        success: true,
        alreadyComplete: true,
        url: pageStatus.url,
      });
    }

    // Log if regenerating with edit instructions
    if (editInstructions) {
      console.log(`[custom-story/generate-page] Regenerating page ${pageId} with edit instructions: "${editInstructions}"`);
    }

    // Check if claimed by another worker (unless claim expired)
    const claimExpired = pageStatus.claimedAt
      ? Date.now() - new Date(pageStatus.claimedAt).getTime() > GENERATION_CONFIG.CLAIM_TIMEOUT_MS
      : true;

    if (pageStatus.claimedBy && pageStatus.claimedBy !== workerId && !claimExpired) {
      console.log(`[custom-story/generate-page] Page ${pageId} claimed by ${pageStatus.claimedBy}, skipping`);
      return NextResponse.json({
        success: false,
        skipped: true,
        reason: "claimed_by_other_worker",
      });
    }

    // === ATOMIC CLAIM WITH VERIFICATION ===
    // This prevents duplicate generation caused by race conditions.
    // The key insight: we can't do a true atomic update on a JSONB array in Supabase,
    // so we use optimistic concurrency: write then verify.

    const claimTimestamp = new Date().toISOString();

    // Step 1: Attempt to claim
    const updatedPageStatuses = pageStatuses.map((p) =>
      p.pageId === pageId
        ? {
            ...p,
            status: "generating" as const,
            claimedBy: workerId,
            claimedAt: claimTimestamp,
            generationId,
          }
        : p
    );

    await supabase
      .from("books")
      .update({
        page_statuses: updatedPageStatuses,
        updated_at: claimTimestamp,
      })
      .eq("id", bookId);

    // Step 2: VERIFY the claim succeeded (critical for race condition prevention)
    // Re-read the book and check if OUR generationId is still in place.
    // If another worker overwrote our claim, their generationId will be there instead.
    const { data: verifyBook } = await supabase
      .from("books")
      .select("page_statuses")
      .eq("id", bookId)
      .single();

    const verifyStatuses = (verifyBook?.page_statuses || []) as PageStatus[];
    const verifyPage = verifyStatuses.find((p) => p.pageId === pageId);

    if (!verifyPage) {
      console.log(`[custom-story/generate-page] Page ${pageId} not found after claim, skipping`);
      return NextResponse.json({
        success: false,
        skipped: true,
        reason: "page_not_found_after_claim",
      });
    }

    // Check if OUR claim is still in place (using generationId as unique identifier)
    if (verifyPage.generationId !== generationId) {
      console.log(`[custom-story/generate-page] RACE CONDITION PREVENTED: Page ${pageId} was claimed by another worker (our genId: ${generationId}, current: ${verifyPage.generationId}). Skipping to prevent duplicate.`);
      return NextResponse.json({
        success: false,
        skipped: true,
        reason: "claim_lost_to_race_condition",
      });
    }

    // Also verify status is still "generating" (not completed by another process)
    if (verifyPage.status === "completed") {
      console.log(`[custom-story/generate-page] Page ${pageId} already completed, skipping`);
      return NextResponse.json({
        success: true,
        alreadyComplete: true,
        url: verifyPage.url,
      });
    }

    console.log(`[custom-story/generate-page] Claim verified for page ${pageId} (genId: ${generationId})`);
    // === END ATOMIC CLAIM ===

    // Check if this is a comic book with panel groupings
    const isComic = isComicBookStyle(metadata.artStyle) && metadata.panelGroups && metadata.panelGroups.length > 0;

    // For comic books, find the panel group for this physical page
    // For regular books, just find the script page
    let scriptPages: ScriptPage[];
    let panelGroup: ComicPanelGroup | undefined;

    if (isComic && metadata.panelGroups) {
      // Find the panel group for this physical page number
      panelGroup = metadata.panelGroups.find((g) => g.physicalPageNumber === pageStatus.pageNumber);
      if (!panelGroup) {
        throw new Error(`Panel group for physical page ${pageStatus.pageNumber} not found`);
      }

      // Gather all script pages in this panel group
      scriptPages = panelGroup.scriptPageNumbers
        .map((scriptPageNum) => metadata.script.find((p) => p.pageNumber === scriptPageNum))
        .filter((p): p is ScriptPage => p !== undefined);

      if (scriptPages.length === 0) {
        throw new Error(`No script pages found for panel group ${pageStatus.pageNumber}`);
      }

      console.log(`[custom-story/generate-page] Comic book: physical page ${pageStatus.pageNumber} has ${scriptPages.length} panels (scenes: ${panelGroup.scriptPageNumbers.join(", ")})`);
    } else {
      // Regular book: single script page
      const scriptPage = metadata.script.find((p) => p.pageNumber === pageStatus.pageNumber);
      if (!scriptPage) {
        throw new Error(`Script page ${pageStatus.pageNumber} not found`);
      }
      scriptPages = [scriptPage];
    }

    // For single-page operations, use the first (and only) script page
    const primaryScriptPage = scriptPages[0];

    // Determine image size for this page (cover vs interior)
    const isCover = pageStatus.pageNumber === 0;
    const logImageSize = isCover ? getPageImageSize("cover") : getPageImageSize("page");

    // Start logging with correct image_size for cost calculation
    const logResult = await startGenerationLog({
      user_id: userId,
      book_id: bookId,
      event_type: isCover ? "cover_generate" : "page_generate",
      page_number: pageStatus.pageNumber,
      character_count: metadata.characterIds.length,
      blueprint_id: "custom",
      blueprint_format: "v1", // Custom stories use v1-like structure
      image_size: logImageSize, // For accurate cost tracking
      model_used: getGenerationModel(isCover ? "cover" : "page"),
    });
    logId = logResult?.id;

    // Build character descriptions with full identity profiles
    const charactersSnapshot = (book.characters_snapshot || []) as CharacterSnapshot[];
    const orderedCharacters = metadata.characterIds
      .map((id) => charactersSnapshot.find((c) => c.id === id))
      .filter((c): c is CharacterSnapshot => c !== undefined);

    // Get character costumes from metadata (for comic book consistency)
    const characterCostumes = (metadata.characterCostumes || []) as CharacterCostume[];
    const costumeMap = new Map<string, string>();
    characterCostumes.forEach(c => costumeMap.set(c.name.toLowerCase(), c.costume));

    if (characterCostumes.length > 0) {
      console.log(`[custom-story/generate-page] Using character costumes: ${characterCostumes.map(c => c.name).join(", ")}`);
    }

    // Build comprehensive character descriptions (with costume if available)
    const characterDescriptions = orderedCharacters.map((c, i) => {
      const costume = costumeMap.get(c.name.toLowerCase());
      return buildCharacterDescription(c, i, costume);
    });

    // Build art style prompt - use comprehensive data if available
    let stylePrompt: string;
    let styleNegativePrompt = "";

    if (metadata.artStyleData) {
      // Use the comprehensive art style data
      stylePrompt = `${metadata.artStyleData.master_style_prompt}

STYLE GUIDELINES:
- Character Design: ${metadata.artStyleData.character_design || "Expressive, age-appropriate characters"}
- Rendering: ${metadata.artStyleData.rendering || "High quality children's book illustration"}
- Colour Palette: ${metadata.artStyleData.colour_palette || "Warm, friendly colours"}
- Lighting: ${metadata.artStyleData.lighting || "Soft, inviting lighting"}
- Environment: ${metadata.artStyleData.environment_design || "Detailed, immersive scenery"}`;
      styleNegativePrompt = metadata.artStyleData.negative_prompt || "";
    } else if (metadata.artStyle === "custom" && metadata.customStyleDescription) {
      stylePrompt = metadata.customStyleDescription;
    } else {
      stylePrompt = artStylePrompts[metadata.artStyle] || artStylePrompts.glow;
    }

    // Build the full prompt with comprehensive character consistency
    // Note: isCover already defined above for logging

    // Build character JSON profiles for each crew member (including costume)
    const characterProfiles = orderedCharacters.map((c) => {
      const height = c.height_cm || getDefaultHeightFromAge(c.age);
      const costume = costumeMap.get(c.name.toLowerCase());
      return {
        name: c.name,
        age: c.age ?? null,
        height_cm: height,
        height_description: getHeightDescription(c.age, height),
        identity: {
          hair_color: c.identity_profile?.hair?.color || null,
          hair_style: c.identity_profile?.hair?.style || null,
          eye_color: c.identity_profile?.eyes?.color || null,
          skin_tone: c.identity_profile?.skinTone || null,
        },
        costume: costume || "casual clothes appropriate to the scene",
      };
    });

    // Build character section with full JSON profiles
    let characterSection = "";
    if (orderedCharacters.length > 0) {
      characterSection = `

## CHARACTER PROFILES (JSON)

Each character has a complete profile that MUST be followed exactly:

\`\`\`json
${JSON.stringify(characterProfiles, null, 2)}
\`\`\`

## CHARACTER RENDERING RULES

For EACH character, use their profile data:
- **Name**: Use as reference when describing the character
- **Age**: Determines body proportions and size
- **Height (height_cm, height_description)**: The EXACT height to draw them
- **Identity (hair_color, hair_style, eye_color, skin_tone)**: Physical appearance - NEVER change these

## HEIGHT RULES

${orderedCharacters.map((c) => {
  const height = c.height_cm || getDefaultHeightFromAge(c.age);
  const heightDesc = getHeightDescription(c.age, height);
  return `- "${c.name}": ${heightDesc} (${height}cm)`;
}).join("\n")}

When multiple characters appear together, their RELATIVE heights must be correct.
A ${orderedCharacters.find(c => (c.age ?? 100) >= 18) ? '170cm adult' : ''} should be visibly taller than a ${orderedCharacters.find(c => (c.age ?? 100) < 12) ? '110cm child' : ''}.

## IDENTITY CONSISTENCY

Each character MUST look the same on EVERY page:
${orderedCharacters.map((c) => {
  const profile = c.identity_profile;
  if (profile) {
    const parts = [];
    if (profile.hair?.color) parts.push(`${profile.hair.color} hair`);
    if (profile.hair?.style) parts.push(`${profile.hair.style} style`);
    if (profile.eyes?.color) parts.push(`${profile.eyes.color} eyes`);
    if (profile.skinTone) parts.push(`${profile.skinTone} skin`);
    return `- "${c.name}": ${parts.join(", ") || "use consistent features"}`;
  }
  return `- "${c.name}": maintain consistent features`;
}).join("\n")}

NEVER change a character's hair color, eye color, or skin tone between pages.

## ⚠️ CHARACTER REFERENCE IMAGES - FACE ONLY (CRITICAL)

The images named "FACE-REF-{name}-IGNORE-CLOTHES.png" show each character's FACE and IDENTITY ONLY.

**USE FROM REFERENCE IMAGES:**
- Face shape, facial features, expressions
- Hair color and style
- Eye color
- Skin tone
- Body type and proportions

**⛔ DO NOT USE FROM REFERENCE IMAGES:**
- ❌ CLOTHING - The reference shows their EVERYDAY clothes, but in THIS STORY they wear DIFFERENT outfits
- ❌ Background/setting
- ❌ Pose

**WHY THIS MATTERS:**
The reference photos were taken in the character's normal everyday clothes.
But THIS STORY puts them in SPECIAL COSTUMES/OUTFITS for the adventure.
If you copy the clothes from the reference, the characters will be wearing the WRONG outfit.

⚠️ ALWAYS dress characters in the costume specified below, NEVER in what they're wearing in the reference photo.

## COSTUMES FOR THIS SCENE

Each character's outfit for this story (wear consistently on EVERY page):

${orderedCharacters.map((c) => {
  const costume = costumeMap.get(c.name.toLowerCase());
  return `- **"${c.name}"**: ${costume || "casual clothes appropriate to the scene"}`;
}).join("\n")}

⚠️ These outfits must remain IDENTICAL across all pages of the book.
`;
    }

    // Build reference images section if any - only include refs mentioned in this page
    let referenceSection = "";
    const mentionedInPage = (metadata.referenceImages || []).filter(
      ref => primaryScriptPage.imageDescription?.toUpperCase().includes(ref.id.toUpperCase())
    );
    if (mentionedInPage.length > 0) {
      referenceSection = `

## SCENE REFERENCE IMAGES

The user has provided SCENE REFERENCE images that are included as input images.
These images show what the user wants specific elements to look like:

${mentionedInPage.map((ref) => `- ${ref.id}: "${ref.displayName || ref.name}" - Use as reference for the scene/setting`).join("\n")}

⚠️ SCENE REFERENCE USAGE:
- These images (labeled "scene-ref-X.png") show WHAT SOMETHING SHOULD LOOK LIKE
- Use them to match the style, colors, or appearance of locations, objects, or backgrounds
- DO NOT put the reference image itself into the scene - use it as inspiration
- The characters in the scene should still be the crew members (character caricatures)
`;
    }

    // Build the prompt - different for comic books vs regular books
    let prompt: string;

    if (isCover) {
      // Cover prompt (same for both comic and regular)
      prompt = `# ${isComic ? "COMIC BOOK" : "CUSTOM CHILDREN'S BOOK"} COVER

Create a professional ${isComic ? "comic book" : "children's book"} cover illustration.

## BOOK TITLE (MUST APPEAR ON COVER)

**"${metadata.bookTitle}"**

The title MUST be:
- Prominently displayed at the TOP of the cover
- ${isComic ? "Bold, dynamic comic-style lettering with outlines" : "Large, decorative, child-friendly font"}
- Clearly readable against the background
- Styled to match the illustration aesthetic

## SCENE DESCRIPTION

${primaryScriptPage.imageDescription}
${characterSection}${referenceSection}
## ART STYLE

${stylePrompt}
${styleNegativePrompt ? `\nAVOID: ${styleNegativePrompt}` : ""}
${metadata.artStyleData?.reference_image_url ? `
⚠️ STYLE REFERENCE IMAGE NOTE:
The last reference image is for ARTISTIC STYLE ONLY. Use it to understand:
- Rendering technique (brushwork, textures, materials)
- Color palette and lighting approach
- Level of detail and stylization
DO NOT copy any characters, objects, poses, or scene content from the style reference.
The scene content comes ONLY from the story description above.
` : ""}
## COVER REQUIREMENTS

1. Display the book title "${metadata.bookTitle}" prominently at the top
2. Feature the main characters in exciting, inviting poses
3. Each character drawn at their CORRECT height based on their age
4. Maintain exact appearance (hair, eyes, skin) for each character
5. ${isComic ? "Bold black outlines, dynamic comic book energy" : "Use warm, friendly colors suitable for ages 4-10"}
6. Create a sense of wonder and adventure
7. High quality, professional ${isComic ? "comic book" : "children's book"} cover illustration

## ⚠️ SAFE MARGINS FOR PRINTING

The image will be cropped ~10% on LEFT and RIGHT edges when printed.
Keep ALL important content (characters, faces, title text, key objects) in the CENTER 80% of the image.
Leave breathing room on the left and right sides - avoid placing characters or text near the edges.

## OUTPUT

A complete book cover with title and characters, ready for printing.${editInstructions ? `

## ⚠️ EDIT INSTRUCTIONS (PRIORITY)

The user has requested specific changes. These take PRIORITY over the original description:

**"${editInstructions}"**

Apply these edits while maintaining character consistency and style.` : ""}`;
    } else if (isComic && panelGroup && panelGroup.panelCount > 0) {
      // Comic book interior page with panel grouping
      const panelLayoutPrompt = buildComicPanelPrompt(
        panelGroup.panelCount,
        scriptPages.map((sp) => ({
          sceneNumber: sp.pageNumber,
          imageDescription: sp.imageDescription,
          storyText: sp.storyText,
        })),
        characterCostumes.length > 0 ? characterCostumes : undefined
      );

      prompt = `# COMIC BOOK PAGE ${pageStatus.pageNumber}

Create a comic book page with ${panelGroup.panelCount} panel${panelGroup.panelCount > 1 ? "s" : ""}.

${panelLayoutPrompt}
${characterSection}${referenceSection}
## ART STYLE

${stylePrompt}
${styleNegativePrompt ? `\nAVOID: ${styleNegativePrompt}` : ""}

## CHARACTER HEIGHT REMINDER

${orderedCharacters.map((c) => {
  const age = c.age;
  const heightDesc = getHeightDescription(age, c.height_cm);
  const ageCategory = getAgeCategory(age);
  return `⚠️ "${c.name}" is ${age !== null && age !== undefined ? `${age} years old` : "an adult"} (${ageCategory}) — draw them at ${heightDesc.toUpperCase()}`;
}).join("\n")}

## OUTPUT

A complete comic book page with ${panelGroup.panelCount} distinct panel${panelGroup.panelCount > 1 ? "s" : ""}.
${panelGroup.panelCount > 1 ? "Each panel clearly separated by thick black borders with white gutters." : "Full-bleed comic illustration with optional panel border."}
Include speech bubbles, sound effects, and motion lines as appropriate.${editInstructions ? `

## ⚠️ EDIT INSTRUCTIONS (PRIORITY)

The user has requested specific changes. These take PRIORITY over the original description:

**"${editInstructions}"**

Apply these edits while maintaining character consistency and style.` : ""}`;
    } else {
      // Regular book interior page (non-comic)
      prompt = `# CUSTOM CHILDREN'S BOOK ILLUSTRATION — PAGE ${pageStatus.pageNumber}

Create a children's book illustration for this page.

## SCENE DESCRIPTION

${primaryScriptPage.imageDescription}
${characterSection}${referenceSection}
## ART STYLE

${stylePrompt}
${styleNegativePrompt ? `\nAVOID: ${styleNegativePrompt}` : ""}
${metadata.artStyleData?.reference_image_url ? `
⚠️ STYLE REFERENCE IMAGE NOTE:
The last reference image is for ARTISTIC STYLE ONLY. Use it to understand:
- Rendering technique (brushwork, textures, materials)
- Color palette and lighting approach
- Level of detail and stylization
DO NOT copy any characters, objects, poses, or scene content from the style reference.
The scene content comes ONLY from the story description above.
` : ""}
## PAGE REQUIREMENTS

1. Illustrate the scene exactly as described
2. Each character drawn at their CORRECT height based on their age
3. Maintain exact appearance (hair, eyes, skin) for each character
4. Characters must look the SAME as on other pages (consistency!)
5. Use warm, friendly colors suitable for ages 4-10
6. Create an engaging, story-driven illustration
7. High quality children's picture book illustration

## ⚠️ SAFE MARGINS FOR PRINTING

The image will be cropped ~10% on LEFT and RIGHT edges when printed.
Keep ALL important content (characters, faces, key objects) in the CENTER 80% of the image.
Leave breathing room on the left and right sides - avoid placing characters or text near the edges.

## ⚠️ IMPORTANT: NO TEXT IN IMAGE

DO NOT include any text, words, letters, titles, captions, or speech bubbles in the image.
This is an ILLUSTRATION ONLY page. The story text will be added separately below the image.
Generate a pure illustration with NO text elements whatsoever.

## CHARACTER HEIGHT REMINDER

${orderedCharacters.map((c) => {
  const age = c.age;
  const heightDesc = getHeightDescription(age, c.height_cm);
  const ageCategory = getAgeCategory(age);
  return `⚠️ "${c.name}" is ${age !== null && age !== undefined ? `${age} years old` : "an adult"} (${ageCategory}) — draw them at ${heightDesc.toUpperCase()}`;
}).join("\n")}

## OUTPUT

A single illustration matching the scene description with all characters at their correct heights.
NO TEXT in the image - illustration only.${editInstructions ? `

## ⚠️ EDIT INSTRUCTIONS (PRIORITY)

The user has requested specific changes. These take PRIORITY over the original description:

**"${editInstructions}"**

Apply these edits while maintaining character consistency and style.` : ""}`;
    }

    // === COMPREHENSIVE GENERATION LOGGING ===
    console.log(`\n${"=".repeat(60)}`);
    console.log(`[custom-story/generate-page] GENERATING PAGE ${pageStatus.pageNumber}`);
    console.log(`${"=".repeat(60)}`);

    console.log(`\n[BOOK INFO]`);
    console.log(`  Book ID: ${bookId}`);
    console.log(`  Book Title: ${metadata.bookTitle}`);
    console.log(`  Art Style: ${metadata.artStyle}`);
    console.log(`  Is Comic Book: ${isComic}`);
    console.log(`  Is Cover: ${isCover}`);
    console.log(`  Edit Instructions: ${editInstructions || "(none)"}`);
    console.log(`  Is Regeneration: ${!!editInstructions}`);

    if (isComic && panelGroup) {
      console.log(`\n[COMIC PANEL GROUP]`);
      console.log(`  Physical Page: ${panelGroup.physicalPageNumber}`);
      console.log(`  Panel Count: ${panelGroup.panelCount}`);
      console.log(`  Script Pages: ${panelGroup.scriptPageNumbers.join(", ")}`);
      console.log(`  Scenes to render: ${scriptPages.length}`);
    }

    console.log(`\n[SCRIPT PAGE${isComic ? "S" : ""}]`);
    scriptPages.forEach((sp, idx) => {
      console.log(`  ${isComic ? `Panel ${idx + 1} - ` : ""}Page Number: ${sp.pageNumber}`);
      console.log(`  Title: ${sp.title}`);
      console.log(`  Story Text: ${sp.storyText?.substring(0, 100)}...`);
      console.log(`  Image Description: ${sp.imageDescription?.substring(0, 200)}...`);
      if (isComic && idx < scriptPages.length - 1) console.log(`  ---`);
    });

    console.log(`\n[CHARACTERS - ${orderedCharacters.length} total]`);
    orderedCharacters.forEach((char, i) => {
      console.log(`  Character ${i + 1}: ${char.name}`);
      console.log(`    - ID: ${char.id}`);
      console.log(`    - Age: ${char.age ?? "not set"}`);
      console.log(`    - Height: ${char.height_cm ?? "auto"}cm`);
      console.log(`    - Type: ${char.character_type || "person"}`);
      if (char.identity_profile) {
        const p = char.identity_profile;
        console.log(`    - Hair: ${p.hair?.color || "?"} ${p.hair?.style || ""}`);
        console.log(`    - Eyes: ${p.eyes?.color || "?"}`);
        console.log(`    - Skin: ${p.skinTone || "?"}`);
      } else {
        console.log(`    - Identity Profile: NOT SET`);
      }
      console.log(`    - Generated Image: ${char.generated_image_url ? "YES" : "NO"}`);
    });

    console.log(`\n[CHARACTER PROFILES JSON]`);
    console.log(JSON.stringify(characterProfiles, null, 2));

    console.log(`\n[REFERENCE IMAGES - ${metadata.referenceImages?.length || 0} total]`);
    if (metadata.referenceImages && metadata.referenceImages.length > 0) {
      metadata.referenceImages.forEach((ref) => {
        console.log(`  ${ref.id}: ${ref.name} (${ref.url?.substring(0, 50)}...)`);
      });
    } else {
      console.log(`  None provided`);
    }

    console.log(`\n[PROMPT]`);
    console.log(`  Length: ${prompt.length} characters`);
    console.log(`  Style Prompt: ${stylePrompt.substring(0, 100)}...`);
    console.log(`\n  FULL PROMPT (first 2000 chars):`);
    console.log(`  ${"-".repeat(50)}`);
    console.log(prompt.substring(0, 2000));
    console.log(`  ${"-".repeat(50)}`);
    console.log(`${"=".repeat(60)}\n`);

    const openai = getOpenAI();

    // Constants for image limits (OpenAI images.edit accepts max 10 images total)
    const MAX_CREW_IMAGES = 5;
    const MAX_SCENE_REFS = 3; // Max 3 scene refs per page, with 5 chars + 3 refs + 1 style = 9 images

    // Download character caricature images as references (max 5)
    console.log(`[custom-story/generate-page] Downloading character caricatures (max ${MAX_CREW_IMAGES})...`);
    const characterImages: ProcessedImage[] = [];
    const crewToDownload = orderedCharacters.slice(0, MAX_CREW_IMAGES);
    for (const char of crewToDownload) {
      if (char.generated_image_url) {
        try {
          const image = await downloadImage(
            char.generated_image_url,
            `Caricature of "${char.name}"`
          );
          characterImages.push(image);
          console.log(`  ✓ Downloaded caricature for ${char.name} (${image.buffer.length} bytes)`);
        } catch (err) {
          console.warn(`  ✗ Failed to download caricature for ${char.name}:`, err);
        }
      } else {
        console.log(`  ⚠ No caricature URL for ${char.name}`);
      }
    }
    if (orderedCharacters.length > MAX_CREW_IMAGES) {
      console.log(`  ℹ Skipped ${orderedCharacters.length - MAX_CREW_IMAGES} characters (over limit)`);
    }

    // Find reference images mentioned in this page's imageDescription
    const mentionedRefIds = new Set<string>();
    const pageImageDesc = primaryScriptPage.imageDescription || "";
    const refMatches = pageImageDesc.match(/#\d{1,2}/g) || [];
    refMatches.forEach((match) => mentionedRefIds.add(match.toUpperCase()));

    // Check for new reference images attached during editing
    const newRefImages = metadata.pendingNewReferenceImages?.[pageId] || [];
    if (newRefImages.length > 0) {
      console.log(`[custom-story/generate-page] Found ${newRefImages.length} new reference image(s) attached for this edit`);
    }

    // Download user reference images mentioned in page (max 3)
    console.log(`[custom-story/generate-page] Downloading scene reference images (max ${MAX_SCENE_REFS})...`);
    const sceneRefImages: ProcessedImage[] = [];

    // First, include any new reference images from the editor (prioritize new over original)
    for (const ref of newRefImages.slice(0, MAX_SCENE_REFS)) {
      try {
        if (ref.url.startsWith("data:")) {
          const base64Match = ref.url.match(/^data:image\/[^;]+;base64,(.+)$/);
          if (base64Match) {
            const buffer = Buffer.from(base64Match[1], "base64");
            sceneRefImages.push({
              buffer,
              dimensions: { width: 1024, height: 1024, aspectRatio: 1, orientation: "square" as const },
              format: "png",
            });
            console.log(`  ✓ Decoded NEW reference ${ref.id}: "${ref.displayName || ref.name}" (${buffer.length} bytes)`);
          }
        } else {
          const image = await downloadImage(
            ref.url,
            `NEW REFERENCE ${ref.id}: "${ref.displayName || ref.name}" - User-provided reference for this edit`
          );
          sceneRefImages.push(image);
          console.log(`  ✓ Downloaded NEW reference ${ref.id} (${image.buffer.length} bytes)`);
        }
      } catch (err) {
        console.warn(`  ✗ Failed to load NEW reference ${ref.id}:`, err);
      }
    }

    // Then include original reference images mentioned in page (if room remains)
    const remainingSlots = MAX_SCENE_REFS - sceneRefImages.length;
    if (remainingSlots > 0 && metadata.referenceImages && metadata.referenceImages.length > 0) {
      // Filter to only images mentioned in this page
      const mentionedRefs = metadata.referenceImages.filter(
        (ref) => mentionedRefIds.has(ref.id.toUpperCase())
      ).slice(0, remainingSlots);

      for (const ref of mentionedRefs) {
        try {
          // Reference images are stored as data URLs
          if (ref.url.startsWith("data:")) {
            // Extract base64 data from data URL
            const base64Match = ref.url.match(/^data:image\/[^;]+;base64,(.+)$/);
            if (base64Match) {
              const buffer = Buffer.from(base64Match[1], "base64");
              sceneRefImages.push({
                buffer,
                dimensions: { width: 1024, height: 1024, aspectRatio: 1, orientation: "square" as const },
                format: "png",
              });
              console.log(`  ✓ Decoded scene reference ${ref.id} (${buffer.length} bytes)`);
            }
          } else {
            // URL-based image
            const image = await downloadImage(
              ref.url,
              `SCENE REFERENCE ${ref.id}: "${ref.displayName || ref.name}" - Use this image as reference for the scene/setting described`
            );
            sceneRefImages.push(image);
            console.log(`  ✓ Downloaded scene reference ${ref.id} (${image.buffer.length} bytes)`);
          }
        } catch (err) {
          console.warn(`  ✗ Failed to load scene reference ${ref.id}:`, err);
        }
      }

      if (mentionedRefs.length === 0) {
        console.log(`  ℹ No reference images mentioned in this page's description`);
      }
    } else {
      console.log(`  ℹ No reference images in book metadata`);
    }

    // Download art style reference image if available
    let styleReferenceImage: ProcessedImage | null = null;
    if (metadata.artStyleData?.reference_image_url) {
      try {
        // Build absolute URL for style reference
        const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://fableandme.com";
        const styleRefUrl = metadata.artStyleData.reference_image_url.startsWith("http")
          ? metadata.artStyleData.reference_image_url
          : `${baseUrl}${metadata.artStyleData.reference_image_url}`;

        styleReferenceImage = await downloadImage(
          styleRefUrl,
          `ART STYLE REFERENCE ONLY - "${metadata.artStyleData.display_name}" - Use for artistic treatment only, NOT for scene content, characters, or objects`
        );
        console.log(`  ✓ Downloaded style reference: ${metadata.artStyleData.display_name} (${styleReferenceImage.buffer.length} bytes)`);
      } catch (err) {
        console.warn(`  ✗ Failed to download style reference:`, err);
      }
    }

    // Convert images to File objects for OpenAI
    // Order: Character caricatures first, then scene references, then style reference last
    const imageFiles: File[] = [];

    // 1. Character caricatures (max 5) - named to emphasize face/identity only
    characterImages.forEach((img, i) => {
      const char = crewToDownload[i];
      const uint8Array = new Uint8Array(img.buffer);
      // Filename emphasizes this is for FACE reference, not clothing
      imageFiles.push(new File([uint8Array], `FACE-REF-${char?.name || i}-IGNORE-CLOTHES.png`, { type: "image/png" }));
    });

    // 2. Scene reference images (max 3)
    sceneRefImages.forEach((img, i) => {
      const uint8Array = new Uint8Array(img.buffer);
      imageFiles.push(new File([uint8Array], `scene-ref-${i + 1}.png`, { type: "image/png" }));
    });

    // 3. Style reference image last (if available)
    if (styleReferenceImage) {
      const uint8Array = new Uint8Array(styleReferenceImage.buffer);
      imageFiles.push(new File(
        [uint8Array],
        `STYLE-REFERENCE-ONLY-${metadata.artStyleData?.id || "custom"}.jpg`,
        { type: "image/jpeg" }
      ));
    }

    console.log(`[custom-story/generate-page] Sending ${imageFiles.length} image(s) to OpenAI:`);
    console.log(`  - ${characterImages.length} character caricatures`);
    console.log(`  - ${sceneRefImages.length} scene references`);
    console.log(`  - ${styleReferenceImage ? "1 style reference" : "0 style references"}`);

    // Generate with timeout
    const TIMEOUT_MS = 240000;
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error(`OpenAI timeout after ${TIMEOUT_MS / 1000}s`)), TIMEOUT_MS);
    });

    // Choose image size from centralized config:
    // - Covers: always landscape (1536x1024)
    // - Comic books: portrait (1024x1536) for vertical panel layouts
    // - Regular pages: based on config (1024x1024 square or 1536x1024 landscape)
    let imageSize: string;
    if (isCover) {
      imageSize = getPageImageSize("cover");
    } else if (isComic) {
      imageSize = getPageImageSize("comic");
    } else {
      imageSize = getPageImageSize("page");
    }
    const pageModel = getGenerationModel(isCover ? "cover" : "page");
    console.log(`[custom-story/generate-page] Image size: ${imageSize}, Model: ${pageModel} (${isComic ? "comic book" : "regular book"})`);

    // Use images.edit if we have character images, otherwise fall back to generate
    let response;
    if (imageFiles.length > 0) {
      console.log(`[custom-story/generate-page] Using images.edit with ${imageFiles.length} reference image(s), model: ${pageModel}`);
      response = await Promise.race([
        openai.images.edit({
          model: pageModel,
          image: imageFiles,
          prompt,
          n: 1,
          size: imageSize as "1024x1024" | "1536x1024" | "1024x1536",
        }),
        timeoutPromise,
      ]);
    } else {
      console.log(`[custom-story/generate-page] Using images.generate (no reference images), model: ${pageModel}`);
      response = await Promise.race([
        openai.images.generate({
          model: pageModel,
          prompt,
          n: 1,
          size: imageSize as "1024x1024" | "1536x1024" | "1024x1536",
          quality: "high",
          output_format: "png",
        }),
        timeoutPromise,
      ]);
    }

    const imageData = response.data?.[0];
    let imageUrl: string | null = null;

    if (imageData?.b64_json) {
      // Upload to Supabase storage - use service client to bypass RLS
      const serviceClient = createServiceClient();
      const filename = `custom-${bookId}/${pageId}-${Date.now()}.png`;
      const buffer = Buffer.from(imageData.b64_json, "base64");

      const { error: uploadError } = await serviceClient.storage
        .from("previews")
        .upload(filename, buffer, {
          contentType: "image/png",
          upsert: true,
        });

      if (uploadError) {
        throw new Error(`Storage upload failed: ${uploadError.message}`);
      }

      const { data: urlData } = serviceClient.storage.from("previews").getPublicUrl(filename);
      imageUrl = urlData.publicUrl;
    } else if (imageData?.url) {
      imageUrl = imageData.url;
    }

    if (!imageUrl) {
      throw new Error("No image data returned from OpenAI");
    }

    const duration = Date.now() - startTime;
    console.log(`[custom-story/generate-page] Page ${pageId} generated in ${duration}ms. URL: ${imageUrl.substring(0, 50)}...`);

    // Update page status to completed
    const { data: latestBook } = await supabase
      .from("books")
      .select("page_statuses, preview_pages")
      .eq("id", bookId)
      .single();

    const latestStatuses = (latestBook?.page_statuses || pageStatuses) as PageStatus[];
    const latestPreviews = (latestBook?.preview_pages || []) as { page_number: number; url: string; title?: string }[];

    const finalPageStatuses = latestStatuses.map((p) =>
      p.pageId === pageId
        ? {
            ...p,
            status: "completed" as const,
            url: imageUrl!,
            completedAt: new Date().toISOString(),
            claimedBy: undefined,
            claimedAt: undefined,
            generationId: undefined,
          }
        : p
    );

    // Add to preview_pages
    const updatedPreviews = [
      ...latestPreviews.filter((p) => p.page_number !== pageStatus.pageNumber),
      { page_number: pageStatus.pageNumber, url: imageUrl, title: primaryScriptPage.title },
    ].sort((a, b) => a.page_number - b.page_number);

    // Check if all pages are complete (based on our local calculation)
    const localAllComplete = finalPageStatuses.every((p) => p.status === "completed");

    await supabase
      .from("books")
      .update({
        status: localAllComplete ? "completed" : "generating_full",
        page_statuses: finalPageStatuses,
        preview_pages: updatedPreviews,
        updated_at: new Date().toISOString(),
      })
      .eq("id", bookId);

    // IMPORTANT: Re-read database to verify completion status
    // This handles race conditions where multiple pages complete simultaneously
    // and may have been updating page_statuses concurrently
    let allComplete = localAllComplete;
    if (!localAllComplete) {
      const { data: verifyBook } = await supabase
        .from("books")
        .select("page_statuses, status")
        .eq("id", bookId)
        .single();

      const verifiedStatuses = (verifyBook?.page_statuses || []) as PageStatus[];
      const verifiedAllComplete = verifiedStatuses.length > 0 &&
        verifiedStatuses.every((p) => p.status === "completed");

      if (verifiedAllComplete && verifyBook?.status !== "completed") {
        console.log(`[custom-story/generate-page] Race condition detected - all ${verifiedStatuses.length} pages complete but status was "${verifyBook?.status}". Fixing...`);
        await supabase
          .from("books")
          .update({
            status: "completed",
            updated_at: new Date().toISOString(),
          })
          .eq("id", bookId);
        allComplete = true;
      }
    }

    // Send completion email if book just finished
    if (allComplete && isEmailConfigured()) {
      try {
        const { data: profile } = await supabase
          .from("profiles")
          .select("email, name")
          .eq("id", userId)
          .single();

        if (profile?.email) {
          const coverPage = updatedPreviews.find(p => p.page_number === 0);
          await sendBookCompletionEmail({
            to: profile.email,
            userName: profile.name || undefined,
            bookTitle: metadata.bookTitle || "Your Custom Story",
            bookId,
            pageCount: finalPageStatuses.length,
            coverImageUrl: coverPage?.url,
          });
        }
      } catch (emailError) {
        console.error("[EMAIL] Error sending completion email:", emailError);
      }
    }

    // Complete logging
    if (logId) {
      await completeGenerationLog(logId, {
        tokens_used: 1,
        output_url: imageUrl,
        image_size: imageSize,
      });
    }

    // Check if spending alert should be sent (non-blocking)
    waitUntil(checkAndSendSpendingAlert());

    // Trigger next pages if not all complete
    if (!allComplete) {
      const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://fableandme.com";
      const { pagesToTrigger } = calculatePagesToTrigger(finalPageStatuses, GENERATION_CONFIG.DEFAULT_CONCURRENCY);

      // Use waitUntil to ensure chain triggers complete
      const chainPromises = pagesToTrigger.map((nextPage) =>
        fetch(`${baseUrl}/api/custom-story/generate-page`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bookId,
            pageId: nextPage.pageId,
            pageNumber: nextPage.pageNumber,
            workerId: generateWorkerId(),
            internalSecret: process.env.CRON_SECRET,
          }),
        })
          .then((res) => {
            console.log(`[custom-story/generate-page] Chain triggered ${nextPage.pageId}: status=${res.status}`);
          })
          .catch((err) => {
            console.error(`[custom-story/generate-page] Failed to trigger ${nextPage.pageId}:`, err);
          })
      );

      waitUntil(Promise.all(chainPromises));
    }

    return NextResponse.json({
      success: true,
      pageId,
      url: imageUrl,
      allComplete,
    });
  } catch (error) {
    const duration = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error(`[custom-story/generate-page] Error after ${duration}ms:`, errorMessage);

    // Log failure
    if (logId) {
      await failGenerationLog(logId, errorMessage);
    }

    // IMPORTANT: Update page status to failed so it doesn't stay stuck in "generating"
    try {
      const body = await request.clone().json().catch(() => ({}));
      const { bookId, pageId } = body;

      if (bookId && pageId) {
        const supabase = createServiceClient();
        const { data: book } = await supabase
          .from("books")
          .select("page_statuses")
          .eq("id", bookId)
          .single();

        if (book?.page_statuses) {
          const pageStatuses = book.page_statuses as PageStatus[];
          const updatedStatuses = pageStatuses.map((p) =>
            p.pageId === pageId
              ? {
                  ...p,
                  status: "failed" as const,
                  error: errorMessage,
                  claimedBy: undefined,
                  claimedAt: undefined,
                  generationId: undefined,
                  retryCount: (p.retryCount || 0) + 1,
                }
              : p
          );

          await supabase
            .from("books")
            .update({
              page_statuses: updatedStatuses,
              updated_at: new Date().toISOString(),
            })
            .eq("id", bookId);

          console.log(`[custom-story/generate-page] Marked page ${pageId} as failed`);
        }
      }
    } catch (updateError) {
      console.error(`[custom-story/generate-page] Failed to update page status:`, updateError);
    }

    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
