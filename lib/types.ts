// Database types

// Identity profile for consistent character representation
export interface IdentityProfile {
  version: number;
  extractedAt: string;
  confirmedAt?: string;

  hair: {
    color: string;
    style: string;
    texture?: string;
    length?: string;
  };
  eyes: {
    color: string;
    shape?: string;
  };
  eyebrows?: {
    color?: string;
    shape?: string;
  };
  facialHair?: {
    type?: string;
    color?: string;
  };
  skinTone: string;
  faceShape?: string;
  distinctiveFeatures: string[];
  uncertainAttributes: string[];
}

export interface Profile {
  id: string;
  name: string | null;
  email: string | null;
  avatar_url: string | null;
  tokens: number;
  tokens_used: number;
  created_at: string;
  updated_at: string;
}

// Token costs for different actions
export const TOKEN_COSTS = {
  CHARACTER_ILLUSTRATION: 1,
  BOOK_COVER: 1, // Single cover page
  BOOK_PAGE: 1,  // Each interior page
  BOOK_PREVIEW_PAGE: 1,
  BOOK_PREVIEW_FULL: 3, // 3 preview pages (for later)
} as const;

// Version history for a page (stored when regenerating)
export interface PageVersion {
  url: string;
  createdAt: string;
  editInstructions?: string;  // What was requested for this version
}

// Page generation status for full book generation
export interface PageStatus {
  pageId: string;         // "cover", "page-1", etc.
  pageNumber: number;
  status: "pending" | "generating" | "completed" | "failed" | "retrying";
  url?: string;
  error?: string;
  startedAt?: string;
  completedAt?: string;
  retryCount: number;
  versions?: PageVersion[];  // Previous versions (most recent first, max 5)

  // Job claiming fields for duplicate prevention
  claimedBy?: string;       // Worker ID that claimed this job
  claimedAt?: string;       // When the job was claimed
  generationId?: string;    // Unique ID for this generation attempt
}

// Generation configuration constants
export const GENERATION_CONFIG = {
  // Concurrency settings
  DEFAULT_CONCURRENCY: 5,       // Number of pages to generate simultaneously
  MIN_CONCURRENCY: 1,
  MAX_CONCURRENCY: 10,

  // Timing settings (in milliseconds)
  CLAIM_TIMEOUT_MS: 5 * 60 * 1000,     // 5 minutes - how long a claim is valid
  STALLED_THRESHOLD_MS: 4 * 60 * 1000, // 4 minutes - when to consider a job stalled
  POLL_INTERVAL_MS: 10000,             // 10 seconds - how often to poll for status
  TRIGGER_INTERVAL_MS: 15000,          // 15 seconds - how often orchestrator triggers

  // Retry settings
  MAX_RETRIES: 3,
  RETRY_DELAY_MS: 10000,  // 10 seconds before retry
} as const;

// Generation config stored in book for resume capability
export interface GenerationConfig {
  bookId: string;         // Blueprint book ID
  characterIds: string[];
  artStyle: string;
  totalPages: number;
  startedAt: string;
  // Expected contents for validation (added for completion validation)
  expectedPageIds?: string[];     // All page IDs expected from blueprint
  expectedPageCount?: number;     // Total expected pages
  blueprintFormat?: "v1" | "v2";  // Blueprint format
  coverPageId?: string;           // Which page is the cover
}

export const NEW_USER_TOKENS = 15;  // 5 for crew + 10 for pages

export interface Character {
  id: string;
  user_id: string;
  name: string;
  original_photo_url: string;
  generated_image_url: string | null;
  generation_status: "pending" | "generating" | "completed" | "failed";
  character_type: "person" | "pet" | "other";
  pet_type: string | null;
  sex: "male" | "female" | null;  // For pronoun generation (he/she, him/her, his/hers)
  age_group: "child" | "adult" | "senior" | null;
  age?: number | null;
  height_cm?: number | null;  // Height in centimeters (defaults based on age)
  physical_description: string | null; // AI-generated description from photo for story scenes
  identity_profile?: IdentityProfile | null;
  identity_confirmed?: boolean;
  identity_version?: number;
  created_at: string;
}

export interface Crew {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
  crew_members?: CrewMemberWithCharacter[];
}

export interface CrewMember {
  id: string;
  crew_id: string;
  character_id: string;
  role: string | null;
}

export interface CrewMemberWithCharacter extends Omit<CrewMember, "character_id"> {
  character: Character;
}

export interface Story {
  id: string;
  slug: string;
  title: string;
  tagline: string | null;
  description: string | null;
  cover_image_url: string | null;
  page_count: number;
  category: string | null;
  is_featured: boolean;
  created_at: string;
}

export interface ArtStyle {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  preview_image_url: string | null;
  prompt_modifier: string | null;
  ages: string | null;
}

// Character snapshot stored with book for resilient generation
export interface CharacterSnapshot {
  id: string;
  name: string;
  character_type?: string;
  pet_type?: string;
  sex?: "male" | "female" | null;
  age?: number | null;
  height_cm?: number | null;
  generated_image_url?: string;
  identity_profile?: IdentityProfile | null;
  identity_confirmed?: boolean;
}

export interface Book {
  id: string;
  user_id: string;
  crew_id: string | null;
  story_id: string | null;
  art_style_id: string | null;
  status: "draft" | "generating" | "preview_ready" | "cover_approved" | "generating_full" | "incomplete" | "completed" | "purchased";
  preview_pages: { url: string; page_number: number; title?: string }[];
  page_statuses?: PageStatus[];
  generation_config?: GenerationConfig;
  characters_snapshot?: CharacterSnapshot[];
  metadata?: Record<string, unknown>;
  free_edits_remaining?: number;  // Free image regenerations (default 3 per book)
  created_at: string;
  updated_at: string;
}

// API response types
export interface ApiResponse<T> {
  data?: T;
  error?: string;
}

// Client-side character state (before saving to DB)
export interface LocalCharacter {
  id: string;
  name: string;
  photoUrl: string | null;
  photoFile: File | null;
  generatedUrl: string | null;
  status: "pending" | "uploading" | "generating" | "completed" | "failed";
  type: "person" | "pet";
  ageGroup: "child" | "adult" | "senior" | null;
  role: string | null;
}

// Available roles for characters
export const CHARACTER_ROLES = [
  "Hero",
  "Sidekick",
  "Guide",
  "Companion",
  "Pet",
  "Villain",
] as const;

// =====================================================
// COMIC BOOK PANEL GROUPING TYPES
// =====================================================

/**
 * A group of consecutive script scenes that will be rendered
 * as panels on a single physical comic book page.
 */
export interface ComicPanelGroup {
  /** Physical book page number (0 = cover, 1+ = interior) */
  physicalPageNumber: number;
  /** Array of script page numbers included in this group (1-4 panels) */
  scriptPageNumbers: number[];
  /** Number of panels on this physical page (1-4) */
  panelCount: number;
  /** AI reasoning for this grouping (for debugging/review) */
  groupingReason?: string;
}

/**
 * Script page content for custom stories
 */
export interface ScriptPageContent {
  pageNumber: number;
  title: string;
  imageDescription: string;
  storyText: string;
}

/**
 * Character costume description for consistency across pages
 * Generated during script creation for comic book styles
 */
export interface CharacterCostume {
  /** Character name */
  name: string;
  /** Detailed costume description (colors, materials, emblems, accessories) */
  costume: string;
}

/**
 * Result from comic book script generation including panel groupings
 */
export interface ComicScriptResult {
  /** All script pages (scenes) */
  pages: ScriptPageContent[];
  /** Panel groupings for comic book style (only present for comic-book style) */
  panelGroups?: ComicPanelGroup[];
  /** Total physical pages in the resulting book */
  physicalPageCount?: number;
  /** Character costumes for consistency (comic books only) */
  characterCostumes?: CharacterCostume[];
}

/**
 * Validation result for panel groupings
 */
export interface PanelGroupValidation {
  valid: boolean;
  errors: string[];
}

/**
 * Validate that panel groupings meet all requirements:
 * - Chronological order (no reordering)
 * - All script pages included exactly once (no duplicates or gaps)
 * - 1-4 panels per group
 */
export function validatePanelGroups(
  panelGroups: ComicPanelGroup[],
  totalScriptPages: number
): PanelGroupValidation {
  const errors: string[] = [];
  const usedPages = new Set<number>();
  let lastPageNumber = -1;

  for (let i = 0; i < panelGroups.length; i++) {
    const group = panelGroups[i];

    // Check panel count (1-4)
    if (group.panelCount < 1 || group.panelCount > 4) {
      errors.push(`Group ${i + 1}: Panel count must be 1-4, got ${group.panelCount}`);
    }

    // Check panel count matches scriptPageNumbers length
    if (group.scriptPageNumbers.length !== group.panelCount) {
      errors.push(`Group ${i + 1}: panelCount (${group.panelCount}) doesn't match scriptPageNumbers length (${group.scriptPageNumbers.length})`);
    }

    // Check chronological order and no duplicates
    for (const pageNum of group.scriptPageNumbers) {
      // Check for duplicates
      if (usedPages.has(pageNum)) {
        errors.push(`Script page ${pageNum} appears more than once`);
      }
      usedPages.add(pageNum);

      // Check chronological order
      if (pageNum <= lastPageNumber) {
        errors.push(`Script pages out of order: ${pageNum} should come after ${lastPageNumber}`);
      }
      lastPageNumber = pageNum;
    }

    // Check physical page number sequence
    if (group.physicalPageNumber !== i) {
      errors.push(`Physical page numbers should be sequential: expected ${i}, got ${group.physicalPageNumber}`);
    }
  }

  // Check all script pages are included (0 = cover, then 1 to totalScriptPages-1 for interior)
  for (let pageNum = 0; pageNum < totalScriptPages; pageNum++) {
    if (!usedPages.has(pageNum)) {
      errors.push(`Script page ${pageNum} is missing from panel groups`);
    }
  }

  // Check no extra pages
  for (const pageNum of usedPages) {
    if (pageNum < 0 || pageNum >= totalScriptPages) {
      errors.push(`Invalid script page number: ${pageNum} (expected 0-${totalScriptPages - 1})`);
    }
  }

  return {
    valid: errors.length === 0,
    errors
  };
}
