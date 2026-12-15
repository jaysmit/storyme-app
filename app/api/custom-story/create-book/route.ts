import { NextRequest, NextResponse } from "next/server";
import { waitUntil } from "@vercel/functions";
import { createClient } from "@/lib/supabase/server";
import { checkTokens, deductTokens } from "@/lib/tokens";
import { TOKEN_COSTS, GENERATION_CONFIG, type PageStatus, type CharacterSnapshot, type ComicPanelGroup, validatePanelGroups } from "@/lib/types";
import { generateWorkerId } from "@/lib/generation-manager";
import { isComicBookStyle } from "@/lib/art-styles";

interface ScriptPage {
  pageNumber: number;
  title: string;
  imageDescription: string;
  storyText: string;
}

interface ReferenceImage {
  id: string;
  url: string;
  name: string;
  displayName?: string;
}

// Art style data with comprehensive prompts for image generation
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
  // New enhanced parameters
  textLength?: string;
  readingAge?: string;
  writingStyle?: string;
  customWritingStyle?: string;
  toneMood?: string;
  lessonMoral?: string;
  includeDialogue?: boolean;
  avoidTopics?: string;
  // Comic book panel groupings
  panelGroups?: ComicPanelGroup[];
  physicalPageCount?: number;
  // Character costumes for consistency (comic books)
  characterCostumes?: CharacterCostume[];
}

// POST /api/custom-story/create-book - Create a custom story book and start generation
export async function POST(request: NextRequest) {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const {
      bookTitle,
      artStyle,
      artStyleData,
      customStyleDescription,
      storyDescription,
      script,
      referenceImages,
      characterIds,
      // New enhanced parameters
      textLength,
      readingAge,
      writingStyle,
      customWritingStyle,
      toneMood,
      lessonMoral,
      includeDialogue,
      avoidTopics,
      // Comic book panel groupings
      panelGroups,
      physicalPageCount,
      // Character costumes for consistency
      characterCostumes,
    } = body as {
      bookTitle: string;
      artStyle: string;
      artStyleData?: ArtStyleData;
      customStyleDescription?: string;
      storyDescription?: string;
      script: ScriptPage[];
      referenceImages: ReferenceImage[];
      characterIds: string[];
      textLength?: string;
      readingAge?: string;
      writingStyle?: string;
      customWritingStyle?: string;
      toneMood?: string;
      lessonMoral?: string;
      includeDialogue?: boolean;
      avoidTopics?: string;
      // Comic book panel groupings
      panelGroups?: ComicPanelGroup[];
      physicalPageCount?: number;
      // Character costumes for consistency
      characterCostumes?: CharacterCostume[];
    };

    // Validate required fields
    if (!bookTitle || !artStyle || !script || script.length === 0 || !characterIds || characterIds.length === 0) {
      return NextResponse.json(
        { error: "Missing required fields: bookTitle, artStyle, script, characterIds" },
        { status: 400 }
      );
    }

    // Check if this is a comic book style with panel groupings
    const isComic = isComicBookStyle(artStyle) && panelGroups && panelGroups.length > 0;

    // Validate panel groups for comic books
    if (isComic && panelGroups) {
      const validation = validatePanelGroups(panelGroups, script.length);
      if (!validation.valid) {
        console.error("[custom-story/create-book] Panel grouping validation failed:", validation.errors);
        return NextResponse.json(
          { error: `Invalid panel groupings: ${validation.errors.join(", ")}` },
          { status: 400 }
        );
      }
      console.log("[custom-story/create-book] Panel groupings validated successfully");
    }

    // For comic books, we generate physical pages (panel groups), not script pages
    // For regular books, we generate one image per script page
    const totalPagesToGenerate = isComic
      ? panelGroups!.length  // Physical pages for comic books
      : script.length;        // Script pages for regular books

    console.log(`[custom-story/create-book] Creating ${isComic ? "comic book" : "book"} "${bookTitle}" with ${script.length} scenes${isComic ? ` (${totalPagesToGenerate} physical pages)` : ""} for user ${user.id.substring(0, 8)}...`);

    // Calculate total tokens needed (all pages including cover)
    const totalPages = totalPagesToGenerate;
    const totalTokensNeeded = totalPages * TOKEN_COSTS.BOOK_PAGE;

    // Check tokens
    const { hasEnough, balance } = await checkTokens(supabase, user.id, totalTokensNeeded);
    if (!hasEnough) {
      return NextResponse.json(
        {
          error: "Insufficient tokens",
          required: totalTokensNeeded,
          balance,
          message: `You need ${totalTokensNeeded} tokens to generate ${totalPages} pages, but you only have ${balance} tokens.`,
        },
        { status: 402 }
      );
    }

    // Fetch character details for snapshot
    const { data: characters } = await supabase
      .from("characters")
      .select("id, name, character_type, pet_type, sex, age, height_cm, generated_image_url, identity_profile, identity_confirmed")
      .in("id", characterIds);

    // Create character snapshot preserving order
    const charactersSnapshot: CharacterSnapshot[] = characterIds
      .map((id) => characters?.find((c) => c.id === id))
      .filter((c): c is NonNullable<typeof c> => c !== undefined)
      .map((c) => ({
        id: c.id,
        name: c.name,
        character_type: c.character_type,
        pet_type: c.pet_type,
        sex: c.sex,
        age: c.age,
        height_cm: c.height_cm,
        generated_image_url: c.generated_image_url,
        identity_profile: c.identity_profile,
        identity_confirmed: c.identity_confirmed,
      }));

    // Create metadata
    const metadata: CustomBookMetadata = {
      isCustomStory: true,
      bookTitle,
      artStyle,
      artStyleData,
      customStyleDescription,
      storyDescription,
      script,
      referenceImages,
      characterIds,
      // New enhanced parameters
      textLength,
      readingAge,
      writingStyle,
      customWritingStyle,
      toneMood,
      lessonMoral,
      includeDialogue,
      avoidTopics,
      // Comic book panel groupings
      panelGroups,
      physicalPageCount,
      // Character costumes for consistency
      characterCostumes,
    };

    if (characterCostumes && characterCostumes.length > 0) {
      console.log(`[custom-story/create-book] Character costumes: ${characterCostumes.map(c => c.name).join(", ")}`);
    }

    // Create page statuses (all pending)
    // For comic books: one status per physical page (panel group)
    // For regular books: one status per script page
    let pageStatuses: PageStatus[];

    if (isComic && panelGroups) {
      // Comic book: statuses track physical pages (panel groups)
      pageStatuses = panelGroups.map((group) => ({
        pageId: group.physicalPageNumber === 0 ? "cover" : `page-${group.physicalPageNumber}`,
        pageNumber: group.physicalPageNumber,
        status: "pending" as const,
        retryCount: 0,
      }));
      console.log(`[custom-story/create-book] Comic book: ${pageStatuses.length} physical pages to generate`);
    } else {
      // Regular book: statuses track script pages
      pageStatuses = script.map((page) => ({
        pageId: page.pageNumber === 0 ? "cover" : `page-${page.pageNumber}`,
        pageNumber: page.pageNumber,
        status: "pending" as const,
        retryCount: 0,
      }));
    }

    // Deduct tokens upfront
    const deducted = await deductTokens(
      supabase,
      user.id,
      totalTokensNeeded,
      "custom_book",
      undefined,
      `Custom book: ${bookTitle} (${totalPages} pages)`
    );
    if (!deducted.success) {
      return NextResponse.json(
        { error: "Failed to reserve tokens" },
        { status: 500 }
      );
    }

    console.log(`[custom-story/create-book] Reserved ${totalTokensNeeded} tokens (balance: ${balance} -> ${deducted.newBalance})`);

    // Create the book
    const { data: book, error: insertError } = await supabase
      .from("books")
      .insert({
        user_id: user.id,
        status: "generating_full",
        preview_pages: [], // Will be populated as pages are generated
        page_statuses: pageStatuses,
        characters_snapshot: charactersSnapshot,
        metadata,
        generation_config: {
          bookId: "custom",
          characterIds,
          artStyle,
          totalPages,
          startedAt: new Date().toISOString(),
          expectedPageIds: pageStatuses.map((p) => p.pageId),
          expectedPageCount: totalPages,
          blueprintFormat: "custom" as "v1" | "v2",
          coverPageId: "cover",
        },
      })
      .select()
      .single();

    if (insertError || !book) {
      console.error("[custom-story/create-book] Insert error:", insertError);
      return NextResponse.json(
        { error: insertError?.message || "Failed to create book" },
        { status: 500 }
      );
    }

    console.log(`[custom-story/create-book] Created book ${book.id}`);

    // Trigger initial batch of pages
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://fableandme.com";
    const initialBatch = pageStatuses.slice(0, GENERATION_CONFIG.DEFAULT_CONCURRENCY);

    console.log(`[custom-story/create-book] Triggering ${initialBatch.length} pages to start generation`);

    // Use waitUntil to ensure fetch calls complete even after response is sent
    // IMPORTANT: Each page gets a UNIQUE workerId to prevent false claim matches
    const triggerPromises = initialBatch.map((page) =>
      fetch(`${baseUrl}/api/custom-story/generate-page`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookId: book.id,
          pageId: page.pageId,
          pageNumber: page.pageNumber,
          workerId: generateWorkerId(), // Unique per page to prevent duplicate claims
          internalSecret: process.env.CRON_SECRET,
        }),
      })
        .then((res) => {
          console.log(`[custom-story/create-book] Triggered ${page.pageId}: status=${res.status}`);
          return res;
        })
        .catch((err) => {
          console.error(`[custom-story/create-book] Failed to trigger page ${page.pageId}:`, err);
        })
    );
    waitUntil(Promise.all(triggerPromises));

    return NextResponse.json({
      success: true,
      bookId: book.id,
      totalPages,
      tokensUsed: totalTokensNeeded,
      newBalance: deducted.newBalance,
      triggeredPages: initialBatch.map((p) => p.pageId),
    });
  } catch (error) {
    console.error("[custom-story/create-book] Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create book" },
      { status: 500 }
    );
  }
}
