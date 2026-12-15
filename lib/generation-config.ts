/**
 * Generation Configuration
 *
 * Centralized config for image generation settings.
 * Easy rollback: change values here and redeploy.
 *
 * IMPORTANT: Cover and interior pages should ALWAYS use the same resolution.
 * This ensures visual consistency throughout the book.
 *
 * COST COMPARISON (as of 2026-12):
 * | Config      | Model                  | Size       | Cost/Image | Savings |
 * |-------------|------------------------|------------|------------|---------|
 * | Current     | gpt-image-2.5-sunburst | 1024x1024  | $0.08      | 20%     |
 * | Previous    | gpt-image-2.5-sunburst | 1536x1024  | $0.10      | -       |
 * | Future Test | gpt-image-1 (DALL-E 3) | 1024x1024  | $0.04      | 60%     |
 */

import type { ImageSize, ModelId, ImageQuality } from "./pricing/pricing-config";

// ============================================================
// GENERATION CONFIG - Change these values to adjust settings
// ============================================================

export const IMAGE_GENERATION_CONFIG = {
  // ============================================================
  // IMAGE SIZES
  // ============================================================

  /**
   * Image size for interior book pages (story illustrations)
   * Options: "1024x1024" (square, $0.08) | "1536x1024" (landscape, $0.10) | "1024x1536" (portrait, $0.10)
   *
   * ROLLBACK: Change to "1536x1024" to restore landscape images
   */
  pageSize: "1024x1024" as ImageSize,

  /**
   * Image size for book covers
   * IMPORTANT: Must match pageSize for visual consistency throughout the book.
   * When changing pageSize, always update coverSize to match.
   */
  coverSize: "1024x1024" as ImageSize,

  /**
   * Image size for comic book interior pages (portrait orientation)
   * Comics use portrait for panel stacking
   */
  comicPageSize: "1024x1536" as ImageSize,

  /**
   * Image size for caricature generation
   * Square for character portraits
   */
  caricatureSize: "1024x1024" as ImageSize,

  // ============================================================
  // MODELS
  // ============================================================

  /**
   * Model for story page generation
   * Options: "gpt-image-2.5-sunburst" (best quality) | "gpt-image-2" (faster, cheaper)
   */
  pageModel: "gpt-image-2.5-sunburst" as ModelId,

  /**
   * Model for cover generation
   * Uses same model as pages for consistency
   */
  coverModel: "gpt-image-2.5-sunburst" as ModelId,

  /**
   * Model for caricature/character illustration
   * Uses gpt-image-2 which is excellent for characters
   */
  caricatureModel: "gpt-image-2" as ModelId,

  // ============================================================
  // QUALITY SETTINGS
  // ============================================================

  /**
   * Quality setting for page generation
   * Options: "high" (full quality) | "low" (faster, 50% cheaper)
   */
  pageQuality: "high" as ImageQuality,

  /**
   * Quality setting for cover generation
   */
  coverQuality: "high" as ImageQuality,

  /**
   * Quality setting for caricatures
   * Using "low" for faster character generation (quality still good)
   */
  caricatureQuality: "low" as ImageQuality,

  // ============================================================
  // FEATURE FLAGS
  // ============================================================

  /**
   * Use square images for interior pages
   * When true: 1024x1024 (saves 20% per image)
   * When false: 1536x1024 (landscape, original setting)
   *
   * ROLLBACK: Set to false to restore landscape images
   */
  useSquareImages: true,

  /**
   * Enable A5 booklet print format
   * When true: Show A5 booklet as print option
   */
  enableA5Booklet: true,
} as const;

// ============================================================
// PREVIOUS CONFIG (for reference/rollback)
// ============================================================

export const LEGACY_IMAGE_CONFIG = {
  pageSize: "1536x1024" as ImageSize,
  coverSize: "1536x1024" as ImageSize,
  comicPageSize: "1024x1536" as ImageSize,
  caricatureSize: "1024x1024" as ImageSize,
  pageModel: "gpt-image-2.5-sunburst" as ModelId,
  coverModel: "gpt-image-2.5-sunburst" as ModelId,
  caricatureModel: "gpt-image-2" as ModelId,
  pageQuality: "high" as ImageQuality,
  coverQuality: "high" as ImageQuality,
  caricatureQuality: "low" as ImageQuality,
} as const;

// ============================================================
// HELPER FUNCTIONS
// ============================================================

/**
 * Get the appropriate image size for a page type
 * Takes into account the useSquareImages feature flag
 *
 * IMPORTANT: Covers and interior pages always use the same size for consistency.
 */
export function getPageImageSize(
  pageType: "cover" | "page" | "comic" | "caricature"
): ImageSize {
  const config = IMAGE_GENERATION_CONFIG;

  switch (pageType) {
    case "cover":
      // Cover matches page size for visual consistency
      return config.useSquareImages ? config.coverSize : LEGACY_IMAGE_CONFIG.coverSize;
    case "page":
      // For regular pages, check the feature flag
      return config.useSquareImages ? config.pageSize : LEGACY_IMAGE_CONFIG.pageSize;
    case "comic":
      return config.comicPageSize;
    case "caricature":
      return config.caricatureSize;
    default:
      return config.pageSize;
  }
}

/**
 * Get the model for a generation type
 */
export function getGenerationModel(
  generationType: "cover" | "page" | "caricature"
): ModelId {
  const config = IMAGE_GENERATION_CONFIG;

  switch (generationType) {
    case "cover":
      return config.coverModel;
    case "page":
      return config.pageModel;
    case "caricature":
      return config.caricatureModel;
    default:
      return config.pageModel;
  }
}

/**
 * Get the quality setting for a generation type
 */
export function getGenerationQuality(
  generationType: "cover" | "page" | "caricature"
): ImageQuality {
  const config = IMAGE_GENERATION_CONFIG;

  switch (generationType) {
    case "cover":
      return config.coverQuality;
    case "page":
      return config.pageQuality;
    case "caricature":
      return config.caricatureQuality;
    default:
      return config.pageQuality;
  }
}

/**
 * Log the current generation config (for debugging)
 */
export function logGenerationConfig(): void {
  const config = IMAGE_GENERATION_CONFIG;
  console.log("[GENERATION CONFIG]");
  console.log(`  Page size: ${getPageImageSize("page")} (square: ${config.useSquareImages})`);
  console.log(`  Cover size: ${config.coverSize}`);
  console.log(`  Comic size: ${config.comicPageSize}`);
  console.log(`  Page model: ${config.pageModel}`);
  console.log(`  Page quality: ${config.pageQuality}`);
}
