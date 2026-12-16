// Art style definitions with comprehensive prompts for image generation
// These styles are used for custom story books

export interface ArtStyle {
  id: string;
  display_name: string;
  description: string;
  reference_image_filename: string;
  character_design: string;
  rendering: string;
  colour_palette: string;
  lighting: string;
  environment_design: string;
  master_style_prompt: string;
  negative_prompt: string;
  consistency_rules: string[];
}

export interface BookStylesConfig {
  schema_version: string;
  style_count: number;
  global_rules: string[];
  styles: ArtStyle[];
}

// Global rules that apply to all styles
export const GLOBAL_STYLE_RULES = [
  "Use the style reference for artistic treatment only, never as the source of character identity or scene content.",
  "Use character references for identity, age, hair, skin tone, body proportions and distinguishing features; use page JSON for scene, action, clothing and composition.",
  "Do not import wizard clothing, castles, dragons, magic or other reference objects into unrelated scenes.",
  "Preserve approved character continuity across pages; adapt lighting and palette to story context without changing medium.",
  "Do not add text, watermarks, logos or extra characters unless explicitly requested.",
  "The reference generation prompt is only for creating style-library images, not for generating customer book pages."
];

// Pre-defined art styles loaded from book-styles.json
export const ART_STYLES: ArtStyle[] = [
  {
    id: "enchanted-glow",
    display_name: "Enchanted Glow",
    description: "Rich painterly digital storybook illustration",
    reference_image_filename: "enchanted-glow.jpg",
    character_design: "Expressive illustrated faces, flowing hair, softly modelled anatomy",
    rendering: "Visible brushwork, textured painted surfaces, fine illustrative details",
    colour_palette: "Deep jewel tones and warm golden accents",
    lighting: "Painterly luminous highlights and atmospheric contrast appropriate to scene",
    environment_design: "Detailed layered painted scenery with atmospheric perspective",
    master_style_prompt: "Render the requested story scene in this artistic medium: Rich painterly digital storybook illustration. Expressive illustrated faces, flowing hair, softly modelled anatomy. Visible brushwork, textured painted surfaces, fine illustrative details. Deep jewel tones and warm golden accents. Painterly luminous highlights and atmospheric contrast appropriate to scene. Detailed layered painted scenery with atmospheric perspective. Apply global rules.",
    negative_prompt: "Glossy CGI, flat vector shapes, unrequested magical effects",
    consistency_rules: [
      "Maintain the same medium, character stylisation, texture and rendering conventions across pages.",
      "Preserve character identity and approved continuity details within the limits of this medium."
    ]
  },
  {
    id: "watercolour-dream",
    display_name: "Watercolour Dream",
    description: "Traditional translucent watercolour on warm textured paper",
    reference_image_filename: "watercolour-dream.jpg",
    character_design: "Soft expressive faces, gentle proportions, delicate facial details",
    rendering: "Wet-on-wet washes, pigment granulation, feathered edges, paper grain",
    colour_palette: "Muted pastels and gentle warm accents",
    lighting: "Diffuse luminous washes, soft shadows",
    environment_design: "Loose atmospheric landscapes, fading edges and layered washes",
    master_style_prompt: "Render the requested story scene in this artistic medium: Traditional translucent watercolour on warm textured paper. Soft expressive faces, gentle proportions, delicate facial details. Wet-on-wet washes, pigment granulation, feathered edges, paper grain. Muted pastels and gentle warm accents. Diffuse luminous washes, soft shadows. Loose atmospheric landscapes, fading edges and layered washes. Apply global rules.",
    negative_prompt: "Hard outlines, glossy CGI, heavy opaque shading",
    consistency_rules: [
      "Maintain the same medium, character stylisation, texture and rendering conventions across pages.",
      "Preserve character identity and approved continuity details within the limits of this medium."
    ]
  },
  {
    id: "pencil-sketch",
    display_name: "Pencil Sketch",
    description: "Detailed traditional graphite drawing on off-white paper",
    reference_image_filename: "pencil-sketch.jpg",
    character_design: "Recognisable expressive faces with carefully drawn contours",
    rendering: "Fine graphite strokes, cross-hatching, tonal shading, paper grain",
    colour_palette: "Monochrome graphite and warm paper",
    lighting: "Tonal contrast through pencil density and reserved highlights",
    environment_design: "Detailed hand-drawn landscapes with lighter distant forms",
    master_style_prompt: "Render the requested story scene in this artistic medium: Detailed traditional graphite drawing on off-white paper. Recognisable expressive faces with carefully drawn contours. Fine graphite strokes, cross-hatching, tonal shading, paper grain. Monochrome graphite and warm paper. Tonal contrast through pencil density and reserved highlights. Detailed hand-drawn landscapes with lighter distant forms. Apply global rules.",
    negative_prompt: "Colour washes, digital gradients, ink-only outlines",
    consistency_rules: [
      "Maintain the same medium, character stylisation, texture and rendering conventions across pages.",
      "Preserve character identity and approved continuity details within the limits of this medium."
    ]
  },
  {
    id: "3d-animated",
    display_name: "3D Animated",
    description: "Premium stylised 3D animated feature-film rendering",
    reference_image_filename: "3d-animated.jpg",
    character_design: "Expressive aligned eyes, rounded facial anatomy, stylised but recognisable likeness, age-appropriate proportions",
    rendering: "Detailed sculpted forms, hair strands, fabric and physically plausible materials",
    colour_palette: "Rich balanced cinematic colours",
    lighting: "Soft directional light, bounce light, rim highlights and depth",
    environment_design: "Immersive dimensional environments with foreground and background separation",
    master_style_prompt: "Render the requested story scene in this artistic medium: Premium stylised 3D animated feature-film rendering. Expressive aligned eyes, rounded facial anatomy, stylised but recognisable likeness, age-appropriate proportions. Detailed sculpted forms, hair strands, fabric and physically plausible materials. Rich balanced cinematic colours. Soft directional light, bounce light, rim highlights and depth. Immersive dimensional environments with foreground and background separation. Apply global rules.",
    negative_prompt: "Photorealistic humans, plastic toy joints, misaligned eyes",
    consistency_rules: [
      "Maintain the same medium, character stylisation, texture and rendering conventions across pages.",
      "Preserve character identity and approved continuity details within the limits of this medium."
    ]
  },
  {
    id: "paper-cut",
    display_name: "Paper Cut",
    description: "Layered handcrafted cut-paper diorama",
    reference_image_filename: "paper-cut.jpg",
    character_design: "Expressive faces assembled from shaped paper, layered hair and clothing",
    rendering: "Matte fibrous paper, cut edges, overlapping layers, subtle relief",
    colour_palette: "Muted earthy colours with warm accents",
    lighting: "Soft directional shadows between paper layers",
    environment_design: "Construct scenery from overlapping cut-paper shapes",
    master_style_prompt: "Render the requested story scene in this artistic medium: Layered handcrafted cut-paper diorama. Expressive faces assembled from shaped paper, layered hair and clothing. Matte fibrous paper, cut edges, overlapping layers, subtle relief. Muted earthy colours with warm accents. Soft directional shadows between paper layers. Construct scenery from overlapping cut-paper shapes. Apply global rules.",
    negative_prompt: "Glossy plastic, smooth CGI, photorealistic textures",
    consistency_rules: [
      "Maintain the same medium, character stylisation, texture and rendering conventions across pages.",
      "Preserve character identity and approved continuity details within the limits of this medium."
    ]
  },
  {
    id: "toy-bricks",
    display_name: "Toy Bricks",
    description: "Interlocking molded plastic toy bricks and articulated toy figures",
    reference_image_filename: "toy-bricks.jpg",
    character_design: "Rounded toy faces, printed expressive eyes, molded hair, jointed limbs",
    rendering: "Visible studs, brick seams, glossy plastic, modular scenery",
    colour_palette: "Saturated primary and secondary colours",
    lighting: "Warm cinematic miniature lighting, plastic reflections",
    environment_design: "Build every object from plausible interlocking pieces",
    master_style_prompt: "Render the requested story scene in this artistic medium: Interlocking molded plastic toy bricks and articulated toy figures. Rounded toy faces, printed expressive eyes, molded hair, jointed limbs. Visible studs, brick seams, glossy plastic, modular scenery. Saturated primary and secondary colours. Warm cinematic miniature lighting, plastic reflections. Build every object from plausible interlocking pieces. Apply global rules.",
    negative_prompt: "Organic skin, seamless realistic scenery, brand logos",
    consistency_rules: [
      "Maintain the same medium, character stylisation, texture and rendering conventions across pages.",
      "Preserve character identity and approved continuity details within the limits of this medium."
    ]
  },
  {
    id: "shadow-silhouette",
    display_name: "Shadow Silhouette",
    description: "Graphic silhouette storybook art with layered atmospheric scenery",
    reference_image_filename: "shadow-silhouette.jpg",
    character_design: "Recognisable profiles, hairstyles, body proportions and clothing outlines; facial details intentionally limited",
    rendering: "Crisp dark shapes, subtle printed texture, layered tonal silhouettes",
    colour_palette: "Deep black and warm amber, orange and rust tonal ramps adapted to scene",
    lighting: "Strong backlighting and luminous backgrounds",
    environment_design: "Readable silhouettes and progressively lighter distant layers",
    master_style_prompt: "Render the requested story scene in this artistic medium: Graphic silhouette storybook art with layered atmospheric scenery. Recognisable profiles, hairstyles, body proportions and clothing outlines; facial details intentionally limited. Crisp dark shapes, subtle printed texture, layered tonal silhouettes. Deep black and warm amber, orange and rust tonal ramps adapted to scene. Strong backlighting and luminous backgrounds. Readable silhouettes and progressively lighter distant layers. Apply global rules.",
    negative_prompt: "Detailed frontal faces, glossy 3D rendering, muddy overlapping silhouettes",
    consistency_rules: [
      "Maintain the same medium, character stylisation, texture and rendering conventions across pages.",
      "Preserve character identity and approved continuity details within the limits of this medium."
    ]
  },
  {
    id: "claymation",
    display_name: "Claymation",
    description: "Hand-sculpted stop-motion clay miniature aesthetic",
    reference_image_filename: "claymation.jpg",
    character_design: "Rounded sculpted faces, expressive inset eyes, recognisable hair and proportions",
    rendering: "Matte modelling clay, subtle fingerprints, sculpting seams, handmade imperfections",
    colour_palette: "Rich playful clay pigments",
    lighting: "Soft studio miniature lighting and contact shadows",
    environment_design: "Hand-sculpted clay scenery with tangible dimensional forms",
    master_style_prompt: "Render the requested story scene in this artistic medium: Hand-sculpted stop-motion clay miniature aesthetic. Rounded sculpted faces, expressive inset eyes, recognisable hair and proportions. Matte modelling clay, subtle fingerprints, sculpting seams, handmade imperfections. Rich playful clay pigments. Soft studio miniature lighting and contact shadows. Hand-sculpted clay scenery with tangible dimensional forms. Apply global rules.",
    negative_prompt: "Plastic brick studs, paper layers, wool fibres, polished CGI",
    consistency_rules: [
      "Maintain the same medium, character stylisation, texture and rendering conventions across pages.",
      "Preserve character identity and approved continuity details within the limits of this medium."
    ]
  },
  {
    id: "anime-adventure",
    display_name: "Anime Adventure",
    description: "Expressive 2D anime adventure illustration",
    reference_image_filename: "anime-adventure.jpg",
    character_design: "Clean expressive eyes, stylised facial features, readable hair shapes, age-appropriate anatomy",
    rendering: "Clean controlled linework, cel shading, hand-painted backgrounds",
    colour_palette: "Clear vibrant colours with harmonious atmospheric accents",
    lighting: "Graphic light and shadow shapes, restrained highlights",
    environment_design: "Detailed painted scenery with clean character silhouettes",
    master_style_prompt: "Render the requested story scene in this artistic medium: Expressive 2D anime adventure illustration. Clean expressive eyes, stylised facial features, readable hair shapes, age-appropriate anatomy. Clean controlled linework, cel shading, hand-painted backgrounds. Clear vibrant colours with harmonious atmospheric accents. Graphic light and shadow shapes, restrained highlights. Detailed painted scenery with clean character silhouettes. Apply global rules.",
    negative_prompt: "Photorealism, 3D materials, comic halftones, speech bubbles",
    consistency_rules: [
      "Maintain the same medium, character stylisation, texture and rendering conventions across pages.",
      "Preserve character identity and approved continuity details within the limits of this medium."
    ]
  },
  {
    id: "pixel-adventure",
    display_name: "Pixel Adventure",
    description: "Detailed 16-bit inspired pixel-art adventure illustration",
    reference_image_filename: "pixel-adventure.jpg",
    character_design: "Recognisable character sprites with expressive pixel clusters and readable silhouettes",
    rendering: "Crisp square pixels on a consistent grid, deliberate clusters, selective dithering",
    colour_palette: "Limited coordinated colour ramps",
    lighting: "Stepped pixel highlights and shadows without smooth gradients",
    environment_design: "Layered pixel-art scenery, detailed sprite-like objects",
    master_style_prompt: "Render the requested story scene in this artistic medium: Detailed 16-bit inspired pixel-art adventure illustration. Recognisable character sprites with expressive pixel clusters and readable silhouettes. Crisp square pixels on a consistent grid, deliberate clusters, selective dithering. Limited coordinated colour ramps. Stepped pixel highlights and shadows without smooth gradients. Layered pixel-art scenery, detailed sprite-like objects. Apply global rules.",
    negative_prompt: "Antialiasing, vector curves, smooth gradients, UI overlays",
    consistency_rules: [
      "Maintain the same medium, character stylisation, texture and rendering conventions across pages.",
      "Preserve character identity and approved continuity details within the limits of this medium."
    ]
  },
  {
    id: "comic-book-simple",
    display_name: "Comic Book (Kids)",
    description: "Bright, playful comic style with bold flat colours and simple shapes - perfect for younger readers",
    reference_image_filename: "comic-book-simple.png",
    character_design: "Oversized heads, big expressive eyes, simplified cute features. Exaggerated cartoon proportions with smaller stylised bodies. Very playful and kid-friendly expressions.",
    rendering: "Extra thick black ink outlines. Very flat, bright saturated colours with minimal shading. Bold graphic shapes. Clean simple linework without complex details.",
    colour_palette: "Super bright, highly saturated primary colours. Bold rainbow palette with maximum contrast.",
    lighting: "Completely flat lighting with no gradients. Pure colour blocks only.",
    environment_design: "Very simplified cartoon backgrounds. Bold geometric shapes. Minimal detail to keep focus on characters and action.",
    master_style_prompt: "Create a vibrant, kid-friendly comic book page using an extra bold, simplified cartoon style. Extra thick black ink outlines with clean simple linework. Super bright, highly saturated flat colours with NO gradients or shading. Very simplified geometric shapes and cartoon environments. Oversized character heads with big expressive eyes and cute simplified features. Exaggerated cartoon proportions. Very playful, bouncy poses and expressions. The style should feel fun, energetic and perfect for young children aged 4-8. Include oversized, super colourful comic sound effects that burst through panel borders. Add lots of motion lines, sparkles, dust clouds and energy effects.",
    negative_prompt: "Photorealism, detailed shading, gradients, muted colours, realistic proportions, complex linework, scary imagery",
    consistency_rules: [
      "Maintain extra simplified cartoon style across all pages.",
      "Keep character features recognisable but in cute cartoon form.",
      "Apply cartoon style to entire character - no realistic faces on cartoon bodies."
    ]
  },
  {
    id: "comic-book-classic",
    display_name: "Comic Book (Classic)",
    description: "Detailed classic comic style with rich shading and painterly backgrounds - for older readers",
    reference_image_filename: "comic-book-classic.png",
    character_design: "Expressive faces with more realistic proportions. Dynamic poses with detailed anatomy. Recognisable features preserved with artistic flair. More sophisticated character rendering.",
    rendering: "Strong black ink outlines with varied line weights. Rich colour gradients and painterly shading. Halftone dots and crosshatching for depth. Detailed textures and atmospheric effects.",
    colour_palette: "Rich, varied colour palette with warm and cool tones. Gradient skies and atmospheric colour shifts. Sophisticated colour harmony.",
    lighting: "Dramatic lighting with gradients, rim lights and atmospheric effects. Painterly light and shadow rendering.",
    environment_design: "Detailed painterly backgrounds with atmospheric perspective. Rich textures, gradient skies, environmental storytelling. Sophisticated scene composition.",
    master_style_prompt: "Create a professionally illustrated comic book page using a classic detailed comic art style. Strong black ink outlines with confident varied line weights. Rich saturated colours with painterly gradients and shading. Detailed halftone dots and crosshatching for depth and texture. More realistic character proportions while maintaining comic stylisation. Expressive faces with detailed features. Dynamic poses with anatomical accuracy. Painterly backgrounds with atmospheric perspective and gradient skies. The style should feel like a classic adventure comic for older readers aged 8+. Include stylised comic sound effects integrated artistically into the composition.",
    negative_prompt: "Photorealism, overly simplified cartoon style, flat colours without depth, childish proportions, overly cute features",
    consistency_rules: [
      "Maintain detailed classic comic style across all pages.",
      "Preserve character identity with sophisticated rendering.",
      "Keep consistent lighting and colour palette throughout."
    ]
  }
];

// Get art style by ID
export function getArtStyle(id: string): ArtStyle | undefined {
  return ART_STYLES.find(style => style.id === id);
}

// Get the reference image URL for a style
export function getStyleReferenceImageUrl(style: ArtStyle): string {
  return `/images/styles/${style.reference_image_filename}`;
}

// Build the complete style instruction for image generation
export function buildStyleInstruction(style: ArtStyle): string {
  return `
ART STYLE REFERENCE (use for artistic treatment only, not scene content):
${style.master_style_prompt}

STYLE GUIDELINES:
- Character Design: ${style.character_design}
- Rendering: ${style.rendering}
- Colour Palette: ${style.colour_palette}
- Lighting: ${style.lighting}
- Environment: ${style.environment_design}

AVOID: ${style.negative_prompt}

CONSISTENCY RULES:
${style.consistency_rules.map(rule => `- ${rule}`).join("\n")}
`.trim();
}

// For UI display - simplified list
export const ART_STYLES_UI = ART_STYLES.map(style => ({
  id: style.id,
  name: style.display_name,
  desc: style.description,
  preview: `/images/styles/${style.reference_image_filename}`
}));

// Check if a style supports comic-book panel layouts
export function isComicBookStyle(styleId: string): boolean {
  return styleId === "comic-book-simple" || styleId === "comic-book-classic";
}

// Build comic panel layout prompt for multi-panel pages
export function buildComicPanelPrompt(panelCount: number, scenes: Array<{
  sceneNumber: number;
  imageDescription: string;
  storyText: string;
}>, characterCostumes?: Array<{ name: string; costume: string }>): string {
  // Build costume reminder if provided
  let costumeReminder = "";
  if (characterCostumes && characterCostumes.length > 0) {
    costumeReminder = `
## ⚠️ CHARACTER COSTUMES - DO NOT COPY FROM REFERENCE PHOTOS

The character reference photos show them in their EVERYDAY clothes.
In THIS STORY, they are wearing SPECIAL COSTUMES for the adventure:

${characterCostumes.map(c => `- **${c.name}**: ${c.costume}`).join("\n")}

⛔ DO NOT draw them in the clothes from their reference photo.
✅ Draw them in the costume listed above.

These outfits must be IDENTICAL across ALL panels and ALL pages of the book.
`;
  }
  if (panelCount === 1) {
    // Single panel = full page splash illustration
    return `
## LAYOUT: FULL-PAGE COMIC SPLASH ILLUSTRATION

Create a SINGLE full-bleed comic book illustration filling the entire page.
This is a dramatic full-page spread - no panel divisions needed.
${costumeReminder}
SCENE CONTENT:
${scenes[0].imageDescription}

${scenes[0].storyText ? `DIALOGUE/NARRATION TO RENDER:
"${scenes[0].storyText}"

Include this text in an appropriate SPEECH BUBBLE (white bubble, bold black lettering, pointer to speaker) or YELLOW NARRATION BOX (rectangular, at top or bottom).` : ""}

VISUAL STYLE:
- Strong thick black ink outlines with clean confident linework
- Bright saturated colours with large areas of flat colour
- Minimal shading using bold colour blocks, occasional halftone dots
- Exaggerated character expressions, dynamic poses
- Oversized colourful comic sound effects where action occurs (WHOOSH!, BOOM!, CRASH!)
- Motion lines, impact bursts, dust clouds and energy trails as appropriate
- Allow elements to extend to the page edges for dramatic effect

Render all supplied text accurately. Ensure text is legible and does not obscure key character features.
The result should feel energetic, expressive and playful with bold graphic identity.
`;
  }

  // Multi-panel layout
  const layoutDescriptions: Record<number, string> = {
    2: "Create 2 panels with creative arrangement: SIDE-BY-SIDE (left/right) or STACKED (top/bottom). Use angled or diagonal gutters for dramatic sequences. Vary sizes based on scene importance.",
    3: "Create 3 panels with dynamic arrangement: ONE LARGE dominant panel + TWO SMALLER supporting panels, or THREE panels in creative grid/strip. Experiment with jagged or angled gutters during action.",
    4: "Create 4 panels in creative arrangement. Use 2x2 grid as baseline but vary panel sizes for visual interest - larger panels for dramatic moments, smaller for quick actions. Use angled gutters during tense sequences."
  };

  let panelScenes = "";
  scenes.forEach((scene, idx) => {
    panelScenes += `
PANEL ${idx + 1} (Scene ${scene.sceneNumber}):
- Visual: ${scene.imageDescription}
${scene.storyText ? `- Dialogue/Narration: "${scene.storyText}"` : "- No text required"}
`;
  });

  return `
## LAYOUT: ${panelCount}-PANEL COMIC PAGE

${layoutDescriptions[panelCount] || `Create ${panelCount} distinct panels on this page with creative, dynamic arrangement.`}
${costumeReminder}
PANEL COMPOSITION:
- Separate panels with THICK BLACK BORDERS and clean WHITE GUTTERS
- Use creative dynamic panel arrangements that reflect story energy and pacing
- Experiment with angled, diagonal or jagged gutters during dramatic sequences
- Allow characters, objects or sound effects to break through panel borders where visually appropriate
- Vary panel sizes: LARGER panels for significant moments, SMALLER for supporting actions
- Maintain LEFT-TO-RIGHT, TOP-TO-BOTTOM reading order
- Each panel is a self-contained scene - do NOT merge scenes into one continuous illustration

${panelScenes}

COMIC VISUAL ELEMENTS:
- Strong thick black ink outlines with clean confident linework
- Bright saturated colours with large flat colour areas, minimal gradients
- Halftone/Ben-Day dot textures where they enhance the comic aesthetic
- Exaggerated character expressions matching each scene's emotion
- WHITE SPEECH BUBBLES with bold black lettering (pointer to speaker)
- YELLOW NARRATION BOXES for story text (rectangular, top/bottom of panel)
- Oversized colourful SOUND EFFECTS: WHOOSH!, BOOM!, CRASH!, FWOOSH!
- MOTION LINES for movement, ACTION LINES for impact, energy trails

CHARACTER CONSISTENCY:
- Apply comic art style to entire character (not realistic face on cartoon body)
- Maintain consistent appearance, proportions and distinguishing features across all panels
- Exaggerated heads and stylised bodies, dynamic poses and dramatic perspectives

CRITICAL REQUIREMENTS:
- All ${panelCount} panels must appear in this single image
- Render each scene as a separate panel - do NOT combine or omit scenes
- Render all supplied dialogue/narration accurately - do NOT invent additional text
- Ensure text is legible and does not obscure important character features
- Prioritise visual storytelling, exaggerated action and bold colours
`;
}
