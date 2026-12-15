import OpenAI from "openai";

// Lazy-load OpenAI client to avoid build-time initialization errors
let _openai: OpenAI | null = null;

export function getOpenAI(): OpenAI {
  if (!_openai) {
    _openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }
  return _openai;
}

// Analyze a photo using GPT-4 Vision and get detailed physical description
export async function analyzePhotoForCharacter(
  photoBase64OrUrl: string,
  characterType: "person" | "pet" | "other" = "person",
  petType?: string
): Promise<string> {
  const openai = getOpenAI();

  // Determine if it's a URL or base64
  const imageContent = photoBase64OrUrl.startsWith("data:")
    ? { type: "image_url" as const, image_url: { url: photoBase64OrUrl } }
    : { type: "image_url" as const, image_url: { url: photoBase64OrUrl } };

  const typePrompt =
    characterType === "pet"
      ? `This is a pet (${petType || "unknown type"}). Describe the animal's breed, size, coloring, fur texture, eye color, distinctive markings, and any unique features.`
      : characterType === "other"
      ? "Describe this character/object in detail including its appearance, colors, and distinctive features."
      : "Describe this person's physical features in detail: approximate age, hair color and style, eye color, face shape, skin tone, any distinctive features like glasses, freckles, dimples, or facial hair.";

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: `You are helping create a children's storybook character. ${typePrompt}

Be specific and detailed so an illustrator could recreate the likeness. Focus on physical appearance only, not clothing. Keep the description under 150 words. Do not include any commentary, just the description.`,
          },
          imageContent,
        ],
      },
    ],
    max_tokens: 300,
  });

  return response.choices[0]?.message?.content || "";
}

// Art style prompt modifiers for DALL-E (optimized - no sparkle effects)
export const artStylePrompts: Record<string, string> = {
  glow: "warm painted illustration with soft lighting, cozy children's book atmosphere, gentle color palette",
  watercolour: "soft watercolor washes and pastel tones, gentle dreamy atmosphere, delicate brush strokes",
  sketch: "hand-drawn graphite pencil on cream paper, detailed sketch style, illustrator's sketchbook feel",
  papercut: "layered paper-cut collage with felt textures, 3D depth and shadows, handmade craft aesthetic",
  anim: "3D animated Pixar-style, smooth cinematic rendering, vibrant colors and clean surfaces",
  silhouette: "bold black silhouettes against soft gradient sky, shadow-puppet style, dramatic contrast",
  bricks: "LEGO toy brick world, everything built from colorful plastic bricks, playful and geometric",
};

// Generate a character image from a photo
export async function generateCharacterImage(
  photoBase64: string,
  artStyle: keyof typeof artStylePrompts,
  characterDescription?: string
): Promise<string> {
  const openai = getOpenAI();
  const styleModifier = artStylePrompts[artStyle] || artStylePrompts.glow;

  const prompt = `Transform this photo into a children's storybook character illustration.
Keep the person's likeness, facial features, and expression recognizable.
Style: ${styleModifier}
${characterDescription ? `Character details: ${characterDescription}` : ""}
The character should look warm, friendly, and suitable for ages 4-10.
High quality children's picture book illustration.`;

  const response = await openai.images.generate({
    model: "gpt-image-1.5",
    prompt,
    n: 1,
    size: "1024x1024",
    quality: "auto",
  });

  return response.data?.[0]?.url || "";
}

// Script page structure for custom stories
export interface ScriptPageContent {
  pageNumber: number;
  title: string;
  imageDescription: string;
  storyText: string;
}

// Comic book panel grouping
export interface ComicPanelGroup {
  physicalPageNumber: number;
  scriptPageNumbers: number[];
  panelCount: number;
  groupingReason?: string;
}

// Extended result for comic book scripts
// Character costume for consistency across comic book pages
export interface CharacterCostume {
  name: string;
  costume: string;
}

export interface ComicScriptResult {
  pages: ScriptPageContent[];
  panelGroups?: ComicPanelGroup[];
  physicalPageCount?: number;
  characterCostumes?: CharacterCostume[];
}

// Reference image types for script generation
interface ReferenceImageInfo {
  id: string;
  displayName: string;
}

interface CrewReference {
  id: string;
  name: string;
  type: string;
}

// Check if art style is comic book
function isComicBookStyle(artStyle: string): boolean {
  return artStyle.toLowerCase().includes("comic");
}

// Generate a full story script from user description
// For comic-book style, also generates panel groupings
export async function generateStoryScript(params: {
  title: string;
  description: string;
  pageCount: number;
  artStyle: string;
  characters: { name: string; description?: string }[];
  letAIDecideTitle?: boolean;
  // Reference images mentioned in description
  referenceImages?: ReferenceImageInfo[];
  crewReferences?: CrewReference[];
  // New enhanced parameters
  textLength?: number | "short" | "medium" | "long"; // Number of lines (1-10) or legacy preset
  readingAge?: string;
  writingStyle?: string;
  customWritingStyle?: string;
  toneMood?: string;
  lessonMoral?: string;
  includeDialogue?: boolean;
  avoidTopics?: string;
}): Promise<ComicScriptResult> {
  const openai = getOpenAI();

  const characterNames = params.characters.map(c => c.name).join(", ");
  const characterDetails = params.characters
    .map(c => `- ${c.name}${c.description ? `: ${c.description}` : ""}`)
    .join("\n");

  const titleInstruction = params.letAIDecideTitle
    ? `- Title: Create an engaging, memorable title based on the story idea below`
    : `- Title: "${params.title}"`;

  // Build text length instruction - support both numeric (1-10 lines) and legacy presets
  let textLengthInstruction: string;
  if (typeof params.textLength === "number") {
    const lines = Math.min(Math.max(params.textLength, 1), 10);
    textLengthInstruction = `exactly ${lines} ${lines === 1 ? "line" : "lines"} of text per page`;
  } else {
    textLengthInstruction = {
      short: "1-2 sentences per page, very brief and simple",
      medium: "3-4 sentences per page, balanced detail",
      long: "5-6 sentences per page, more detailed and descriptive"
    }[params.textLength || "medium"] || "3-4 sentences per page, balanced detail";
  }

  // Build reading age instruction
  const readingAgeInstruction = {
    toddler: "ages 2-4: very simple vocabulary (50-100 words), extremely short sentences, repetitive patterns, concrete concepts only",
    preschool: "ages 4-6: simple vocabulary, short sentences, easy concepts, some repetition for engagement",
    "early-reader": "ages 6-8: growing vocabulary, clear narrative structure, slightly longer sentences",
    chapter: "ages 8-10: richer vocabulary, more complex plot elements, varied sentence structure",
    advanced: "ages 10+: advanced vocabulary, mature themes appropriate for pre-teens, sophisticated narrative"
  }[params.readingAge || "preschool"];

  // Build writing style instruction
  let writingStyleInstruction = "";
  switch (params.writingStyle) {
    case "rhyming":
      writingStyleInstruction = "Write in RHYMING verse - every 2-4 lines should rhyme. Create musical, bouncy rhythm like classic nursery rhymes.";
      break;
    case "narrative":
      writingStyleInstruction = "Write in classic narrative prose - clear storytelling with descriptive language.";
      break;
    case "humorous":
      writingStyleInstruction = "Write with HUMOR - include silly situations, playful wordplay, and jokes that make kids giggle.";
      break;
    case "educational":
      writingStyleInstruction = "Write with EDUCATIONAL elements woven naturally into the story - teach concepts through the narrative.";
      break;
    case "dramatic":
      writingStyleInstruction = "Write with DRAMATIC flair - build suspense, excitement, and emotional peaks throughout the story.";
      break;
    case "calming":
      writingStyleInstruction = "Write in a CALMING, bedtime style - soothing language, gentle pacing, peaceful imagery.";
      break;
    case "adult-banter":
      writingStyleInstruction = "Write with ADULT HUMOR and WITTY BANTER - clever dialogue, sarcastic exchanges, dry wit, innuendo that goes over kids' heads (keep it PG-13), pop culture references, and situations that adults find genuinely funny. NOT a children's book tone - write for mature readers who appreciate smart humor.";
      break;
    case "custom":
      writingStyleInstruction = params.customWritingStyle
        ? `Write in this CUSTOM STYLE: ${params.customWritingStyle}`
        : "Write in classic narrative prose.";
      break;
    default:
      writingStyleInstruction = "Write in classic narrative prose - clear storytelling with descriptive language.";
  }

  // Build optional sections
  const toneMoodSection = params.toneMood
    ? `\n- Tone/Mood: ${params.toneMood} - ensure the entire story maintains this feeling`
    : "";

  const lessonSection = params.lessonMoral
    ? `\n- Lesson/Moral: Weave this message naturally into the story: "${params.lessonMoral}"`
    : "";

  const dialogueSection = params.includeDialogue === false
    ? `\n- Dialogue: DO NOT include any character dialogue. Use only third-person narration.`
    : `\n- Dialogue: Include natural character dialogue with speech marks where appropriate.`;

  const avoidSection = params.avoidTopics
    ? `\n- AVOID these topics/elements: ${params.avoidTopics}`
    : "";

  // Build reference images section
  let referenceImagesSection = "";
  if ((params.referenceImages && params.referenceImages.length > 0) || (params.crewReferences && params.crewReferences.length > 0)) {
    referenceImagesSection = "\n\nREFERENCE IMAGES PROVIDED:\n";
    referenceImagesSection += "The user has uploaded reference images to be used in the book illustrations.\n\n";

    if (params.crewReferences && params.crewReferences.length > 0) {
      referenceImagesSection += "CREW MEMBERS (characters to include):\n";
      params.crewReferences.forEach(ref => {
        referenceImagesSection += `- ${ref.id}: ${ref.name}\n`;
      });
    }

    if (params.referenceImages && params.referenceImages.length > 0) {
      referenceImagesSection += "\nUPLOADED SCENE REFERENCE IMAGES:\n";
      params.referenceImages.forEach(ref => {
        referenceImagesSection += `- ${ref.id}: ${ref.displayName || "uploaded image"}\n`;
      });
      referenceImagesSection += "\n⚠️ CRITICAL REQUIREMENT: You MUST use EVERY uploaded reference image in at least one page.\n";
      referenceImagesSection += "Each reference ID listed above MUST appear in at least one imageDescription.\n";
      referenceImagesSection += "Distribute references across pages so each one is used at least once.\n";
      referenceImagesSection += "Format: Include 'Use reference #XX for [element/scene]' in the imageDescription.\n";
      referenceImagesSection += `\nYou have ${params.referenceImages.length} reference images. Ensure ALL ${params.referenceImages.length} appear in your imageDescriptions.\n`;
    }
  }

  const isComic = isComicBookStyle(params.artStyle);

  // Comic-specific text formatting
  let comicTextInstructions = "";
  let costumeInstructions = "";
  if (isComic) {
    comicTextInstructions = `
COMIC BOOK WRITING STYLE (REQUIRED):
- Use SHORT, PUNCHY dialogue - comic speech bubbles must be brief
- Include COMIC SOUND EFFECTS where appropriate (POW!, WHOOSH!, CRASH!, ZAP!, etc.)
- Focus on ACTION and REACTIONS - show don't tell
- Write expressive character reactions ("Wow!", "Oh no!", "Let's go!")
- Keep narration CONCISE - think caption boxes, not paragraphs
- Each scene should have clear visual ACTION that can be drawn

NOTE: For comic books, "pages" means STORY SCENES (panels), not physical book pages.
Multiple scenes will be grouped into comic panels on each physical page.
`;

    costumeInstructions = `
CHARACTER COSTUMES (CRITICAL FOR CONSISTENCY):
You MUST define a detailed costume/outfit for EACH character that will be worn throughout the entire comic.
These costumes will be used on EVERY page to ensure visual consistency.

For each character, describe:
- Main clothing items (cape, suit, dress, armor, etc.)
- Colors (be specific: "royal blue" not just "blue")
- Distinctive features (emblems, symbols, patterns, logos)
- Accessories (mask, belt, boots, gloves, headwear)
- Materials/textures if relevant (metallic, leather, flowing fabric)

Example: "Red cape with gold trim, blue spandex bodysuit with yellow star emblem on chest, red boots with white soles, yellow utility belt"
`;
  }

  // Comic panel grouping instructions
  let panelGroupingInstructions = "";
  let jsonFormat = "";

  if (isComic) {
    panelGroupingInstructions = `
PANEL GROUPING (COMIC BOOKS ONLY):
After creating the story scenes, you must also create panel groupings.
Group consecutive scenes into physical book pages based on:
- Narrative pacing (dramatic moments get full pages)
- Scene continuity (related actions grouped together)
- Dialogue flow (conversations stay together)
- Action sequences (quick actions in multiple panels)
- Emotional significance (important moments get emphasis)

RULES:
- 1-4 panels (scenes) per physical page
- Full-page panels for dramatic/important moments
- Multi-panel pages for sequential actions or dialogue
- Scenes MUST stay in chronological order
- Every scene must be included exactly once
- Cover (scene 0) is always its own physical page
`;

    jsonFormat = `
Respond with ONLY a JSON object in this exact format:
{
  "pages": [
    {
      "pageNumber": 0,
      "title": "${params.letAIDecideTitle ? "Your Created Book Title Here" : "Cover Title"}",
      "imageDescription": "Detailed description of the cover image...",
      "storyText": ""
    },
    {
      "pageNumber": 1,
      "title": "Scene Title",
      "imageDescription": "Detailed description with action, expressions, comic elements...",
      "storyText": "Short punchy dialogue or narration with sound effects..."
    }
  ],
  "panelGroups": [
    {
      "physicalPageNumber": 0,
      "scriptPageNumbers": [0],
      "panelCount": 1,
      "groupingReason": "Cover - full page"
    },
    {
      "physicalPageNumber": 1,
      "scriptPageNumbers": [1, 2],
      "panelCount": 2,
      "groupingReason": "Opening scenes grouped for pacing"
    }
  ],
  "characterCostumes": [
    {
      "name": "Character Name",
      "costume": "Detailed costume description with colors, materials, emblems, accessories..."
    }
  ]
}`;
  } else {
    jsonFormat = `
Respond with ONLY a JSON array in this exact format:
[
  {
    "pageNumber": 0,
    "title": "${params.letAIDecideTitle ? "Your Created Book Title Here" : "Cover Title"}",
    "imageDescription": "Detailed description of the cover image...",
    "storyText": ""
  },
  {
    "pageNumber": 1,
    "title": "Chapter Title",
    "imageDescription": "Detailed description of this page's illustration...",
    "storyText": "The story text that appears on this page..."
  }
]`;
  }

  const prompt = `You are a children's book author. Create a complete story script for a ${params.pageCount}-${isComic ? "scene" : "page"} ${isComic ? "comic book" : "picture book"}.

BOOK DETAILS:
${titleInstruction}
- Art Style: ${params.artStyle}
- Main Characters: ${characterNames}

CHARACTER DETAILS:
${characterDetails}

USER'S STORY IDEA:
${params.description}
${referenceImagesSection}
TEXT FORMATTING:
- Text Length: ${textLengthInstruction}
- Reading Level: ${readingAgeInstruction}
- Writing Style: ${writingStyleInstruction}${toneMoodSection}${lessonSection}${dialogueSection}${avoidSection}
${comicTextInstructions}${costumeInstructions}
INSTRUCTIONS:
1. Create exactly ${params.pageCount + 1} ${isComic ? "scenes" : "pages"} (including cover as ${isComic ? "scene" : "page"} 0)
2. ${isComic ? "Scene" : "Page"} 0 is the COVER - ${params.letAIDecideTitle ? "use your created title as the page title, " : ""}no story text, just an exciting image description featuring the main characters and title
3. ${isComic ? "Scenes" : "Pages"} 1-${params.pageCount} tell the complete story with beginning, middle, and end
4. Each ${isComic ? "scene" : "page"} needs:
   - A descriptive title (2-5 words)${params.letAIDecideTitle ? ` - For ${isComic ? "scene" : "page"} 0, this should be the book's main title you've created` : ""}
   - A detailed image description (what the illustrator should draw - be specific about character positions, expressions, settings, lighting, mood)
   - Story text following the TEXT FORMATTING requirements above
5. Make sure ALL characters appear in the story naturally
6. The story should be heartwarming, age-appropriate, and have a satisfying conclusion
${panelGroupingInstructions}
${jsonFormat}`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "system",
        content: "You are a creative children's book author. Always respond with valid JSON only, no markdown formatting."
      },
      {
        role: "user",
        content: prompt
      }
    ],
    max_tokens: 4000,
    temperature: 0.8,
  });

  const content = response.choices[0]?.message?.content || "[]";

  // Parse JSON, removing any markdown code blocks if present
  const cleanContent = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();

  // Post-process: Fix capitalization issues (capitals after commas should be lowercase)
  // Only capitalize after: . ! ? and at start of text
  const fixCapitalization = (text: string): string => {
    if (!text) return text;

    // Split into sentences first to preserve proper sentence capitalization
    // Then fix mid-sentence capitals after commas
    return text.replace(/, ([A-Z])/g, (match, letter) => {
      // Check if this is actually a proper noun or "I" - keep it capitalized
      // For safety, we'll be conservative and only lowercase obvious cases
      // Don't lowercase: I, names starting with capitals that follow comma
      if (letter === "I") return match;
      return `, ${letter.toLowerCase()}`;
    });
  };

  try {
    const parsed = JSON.parse(cleanContent);

    // Handle comic book format (object with pages and panelGroups)
    if (isComic && parsed.pages && Array.isArray(parsed.pages)) {
      const pages = (parsed.pages as ScriptPageContent[]).map(page => ({
        ...page,
        storyText: fixCapitalization(page.storyText || ""),
      }));

      const panelGroups = parsed.panelGroups as ComicPanelGroup[] | undefined;
      const physicalPageCount = panelGroups?.length || pages.length;
      const characterCostumes = parsed.characterCostumes as CharacterCostume[] | undefined;

      console.log(`[generateStoryScript] Comic book: ${pages.length} scenes -> ${physicalPageCount} physical pages`);
      if (characterCostumes) {
        console.log(`[generateStoryScript] Character costumes: ${characterCostumes.map(c => c.name).join(", ")}`);
      }

      return {
        pages,
        panelGroups,
        physicalPageCount,
        characterCostumes,
      };
    }

    // Handle regular book format (array of pages)
    const pages = (Array.isArray(parsed) ? parsed : parsed.pages || []) as ScriptPageContent[];

    // Apply capitalization fix to all story text
    return {
      pages: pages.map(page => ({
        ...page,
        storyText: fixCapitalization(page.storyText || ""),
      }))
    };
  } catch (e) {
    console.error("Failed to parse script JSON:", e, "Content:", cleanContent);
    throw new Error("Failed to generate story script");
  }
}

// Regenerate a single page based on feedback
export async function regenerateScriptPage(params: {
  currentPage: ScriptPageContent;
  feedback: string;
  bookTitle: string;
  artStyle: string;
  characters: { name: string; description?: string }[];
}): Promise<ScriptPageContent> {
  const openai = getOpenAI();

  const characterNames = params.characters.map(c => c.name).join(", ");

  const prompt = `You are revising a page from a children's picture book.

BOOK: "${params.bookTitle}"
ART STYLE: ${params.artStyle}
CHARACTERS: ${characterNames}

CURRENT PAGE ${params.currentPage.pageNumber}:
- Title: ${params.currentPage.title}
- Image Description: ${params.currentPage.imageDescription}
- Story Text: ${params.currentPage.storyText}

USER FEEDBACK:
${params.feedback}

Please revise this page based on the feedback. Keep the same page number.
Respond with ONLY a JSON object in this exact format:
{
  "pageNumber": ${params.currentPage.pageNumber},
  "title": "New or same title",
  "imageDescription": "Updated image description...",
  "storyText": "Updated story text..."
}`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "system",
        content: "You are a creative children's book author. Always respond with valid JSON only, no markdown formatting."
      },
      {
        role: "user",
        content: prompt
      }
    ],
    max_tokens: 1000,
    temperature: 0.7,
  });

  const content = response.choices[0]?.message?.content || "{}";
  const cleanContent = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();

  try {
    return JSON.parse(cleanContent) as ScriptPageContent;
  } catch (e) {
    console.error("Failed to parse page JSON:", e);
    throw new Error("Failed to regenerate page");
  }
}

// Generate a book page image
export async function generatePageImage(
  sceneDescription: string,
  characters: { name: string; description: string }[],
  artStyle: keyof typeof artStylePrompts
): Promise<string> {
  const openai = getOpenAI();
  const styleModifier = artStylePrompts[artStyle] || artStylePrompts.glow;
  const characterList = characters
    .map((c) => `${c.name}: ${c.description}`)
    .join("; ");

  const prompt = `${sceneDescription}
Characters in scene: ${characterList}
Art style: ${styleModifier}
Children's picture book illustration, warm and friendly, suitable for ages 4-10.
High quality, vibrant, engaging storytelling illustration.`;

  const response = await openai.images.generate({
    model: "gpt-image-1.5",
    prompt,
    n: 1,
    size: "1792x1024", // Landscape for book pages
    quality: "high",
  });

  return response.data?.[0]?.url || "";
}
