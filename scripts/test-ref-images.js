/**
 * Test script for custom story reference images
 * Run with: node scripts/test-ref-images.js
 */

const BASE_URL = "https://storyme-app-roan.vercel.app";

// A tiny 1x1 red pixel PNG as base64 for testing
const TINY_RED_PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==";
const TINY_BLUE_PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPj/HwADBwIAMCbHYQAAAABJRU5ErkJggg==";

async function testGenerateScript() {
  console.log("=".repeat(60));
  console.log("TEST: Generate Script with Reference Images");
  console.log("=".repeat(60));

  const payload = {
    title: "Test Book with References",
    description: `A magical adventure where the hero finds a castle that looks like #01 and
                  explores a beautiful forest like in #02. The main character Leon discovers
                  the secret entrance near a glowing tree.`,
    pageCount: 3,
    artStyle: "glow",
    characterIds: [], // Would need real IDs in production
    letAIDecideTitle: false,
    referenceImages: [
      { id: "#01", displayName: "Fantasy Castle" },
      { id: "#02", displayName: "Enchanted Forest" },
    ],
    crewReferences: [
      { id: "#C01", name: "Leon", type: "crew" },
    ],
    textLength: "medium",
    readingAge: "preschool",
    writingStyle: "narrative",
  };

  console.log("\nPayload being sent:");
  console.log(JSON.stringify(payload, null, 2));

  console.log("\n[NOTE] This would require authentication to actually call.");
  console.log("The reference images section in the prompt would include:");
  console.log(`
REFERENCE IMAGES PROVIDED:
The user has provided reference images that may be mentioned in their story description.
When you see a reference ID (like #01) in the description, include that reference in the imageDescription for that page.

CREW MEMBERS (automatically included):
- #C01: Leon

UPLOADED REFERENCE IMAGES:
- #01: Fantasy Castle
- #02: Enchanted Forest

IMPORTANT: When the user mentions a reference ID in their description (e.g., 'make the castle look like #01'),
you MUST include that reference in the imageDescription for the relevant page.
Format: 'Use reference #01 for the [element]' in the image description.
  `);

  return payload;
}

async function testGeneratePagePayload() {
  console.log("\n" + "=".repeat(60));
  console.log("TEST: Generate Page with Reference Images");
  console.log("=".repeat(60));

  // Simulate what the metadata would look like in a book
  const bookMetadata = {
    isCustomStory: true,
    bookTitle: "Test Book with References",
    artStyle: "glow",
    artStyleData: {
      id: "glow",
      display_name: "Enchanted Glow",
      master_style_prompt: "Warm painted illustration with soft lighting",
      negative_prompt: "dark, scary",
      reference_image_url: "/images/styles/enchanted-glow.jpg",
    },
    storyDescription: "A magical adventure...",
    script: [
      {
        pageNumber: 0,
        title: "Test Book with References",
        imageDescription: "A magical castle that looks like #01 surrounded by an enchanted forest like in #02",
        storyText: "",
      },
      {
        pageNumber: 1,
        title: "The Discovery",
        imageDescription: "Leon discovers the castle entrance, the castle architecture should match #01",
        storyText: "Leon found the magical castle...",
      },
      {
        pageNumber: 2,
        title: "The Forest Path",
        imageDescription: "Walking through the forest with tall trees and magical creatures",
        storyText: "The forest was full of wonder...",
      },
    ],
    referenceImages: [
      { id: "#01", url: TINY_RED_PNG, name: "castle.jpg", displayName: "Fantasy Castle" },
      { id: "#02", url: TINY_BLUE_PNG, name: "forest.jpg", displayName: "Enchanted Forest" },
    ],
    characterIds: ["dummy-char-id-1"],
  };

  console.log("\nBook metadata structure:");
  console.log(JSON.stringify({
    ...bookMetadata,
    referenceImages: bookMetadata.referenceImages.map(r => ({
      ...r,
      url: r.url.substring(0, 50) + "...",
    })),
  }, null, 2));

  // Simulate what the API would extract for page 0 (cover)
  console.log("\n--- Page 0 (Cover) Analysis ---");
  const page0Desc = bookMetadata.script[0].imageDescription;
  const page0Refs = page0Desc.match(/#\d{1,2}/g) || [];
  console.log(`Image Description: "${page0Desc}"`);
  console.log(`References found: ${page0Refs.join(", ") || "none"}`);
  console.log(`References to download: ${page0Refs.length} (max 3)`);

  // Simulate what the API would extract for page 1
  console.log("\n--- Page 1 Analysis ---");
  const page1Desc = bookMetadata.script[1].imageDescription;
  const page1Refs = page1Desc.match(/#\d{1,2}/g) || [];
  console.log(`Image Description: "${page1Desc}"`);
  console.log(`References found: ${page1Refs.join(", ") || "none"}`);
  console.log(`References to download: ${page1Refs.length} (max 3)`);

  // Simulate what the API would extract for page 2
  console.log("\n--- Page 2 Analysis ---");
  const page2Desc = bookMetadata.script[2].imageDescription;
  const page2Refs = page2Desc.match(/#\d{1,2}/g) || [];
  console.log(`Image Description: "${page2Desc}"`);
  console.log(`References found: ${page2Refs.join(", ") || "none"}`);
  console.log(`No references mentioned - only character caricatures will be sent`);

  console.log("\n--- Expected API Behavior ---");
  console.log(`
For each page, the generate-page API will:

1. Download character caricatures (max 5)
   - From characters_snapshot in the book record

2. Find reference images mentioned in THIS page's imageDescription
   - Page 0: #01, #02 → 2 scene refs
   - Page 1: #01 → 1 scene ref
   - Page 2: none → 0 scene refs

3. Download/decode scene reference images (max 3)
   - Data URLs are decoded from base64
   - HTTP URLs are downloaded

4. Download art style reference image (if available)
   - Used for artistic style only

5. Send to OpenAI images.edit:
   - [character-1.png, character-2.png, ...]  (max 5)
   - [scene-ref-1.png, scene-ref-2.png, ...]  (max 3)
   - [STYLE-REFERENCE-ONLY-glow.jpg]          (if available)

Total images per page: up to 9 (5 + 3 + 1)
  `);

  return bookMetadata;
}

async function main() {
  console.log("Testing Custom Story Reference Images API\n");

  await testGenerateScript();
  await testGeneratePagePayload();

  console.log("\n" + "=".repeat(60));
  console.log("TEST COMPLETE");
  console.log("=".repeat(60));
  console.log("\nTo test with real data:");
  console.log("1. Go to https://storyme-app-roan.vercel.app/create/custom");
  console.log("2. Select crew members");
  console.log("3. Upload reference images");
  console.log("4. Write description mentioning #01, #02, etc.");
  console.log("5. Generate the book");
  console.log("6. Check server logs for image download messages");
}

main().catch(console.error);
