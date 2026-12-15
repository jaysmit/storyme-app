/**
 * Analytics Helper
 *
 * PostHog UX tracking for beta users.
 * All tracking is gated by cookie consent.
 *
 * Usage:
 *   import { trackEvent, trackFunnel, identifyUser } from "@/lib/analytics";
 *   trackEvent("book_created", { bookId: "123", artStyle: "watercolor" });
 *   trackFunnel("create_book", "step_2_characters");
 *   identifyUser(userId, { email: "user@example.com" });
 */

import posthog from "posthog-js";

// ============================================================
// CONFIGURATION
// ============================================================

const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const POSTHOG_HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://app.posthog.com";

// ============================================================
// SESSION RECORDING CONTROL
// ============================================================

/**
 * Check if session recording should be enabled.
 * Only enable for specific beta testers via URL param: ?debug=record
 *
 * This keeps costs down while allowing detailed debugging for specific users.
 */
export function shouldEnableRecording(): boolean {
  if (typeof window === "undefined") return false;

  // Check URL param
  const params = new URLSearchParams(window.location.search);
  if (params.get("debug") === "record") {
    // Store in sessionStorage so it persists during navigation
    sessionStorage.setItem("posthog_recording", "true");
    return true;
  }

  // Check sessionStorage for previously enabled recording
  return sessionStorage.getItem("posthog_recording") === "true";
}

// ============================================================
// INITIALIZATION
// ============================================================

let isInitialized = false;

/**
 * Initialize PostHog analytics.
 * Should be called after user consents to cookies.
 */
export function initAnalytics(): void {
  if (typeof window === "undefined") return;
  if (isInitialized) return;
  if (!POSTHOG_KEY) {
    console.log("[Analytics] No PostHog key configured, skipping init");
    return;
  }

  const enableRecording = shouldEnableRecording();

  posthog.init(POSTHOG_KEY, {
    api_host: POSTHOG_HOST,
    // Capture pageviews automatically
    capture_pageview: true,
    // Capture pageleaves for time-on-page metrics
    capture_pageleave: true,
    // Session recording - only for specific users
    disable_session_recording: !enableRecording,
    // Respect Do Not Track
    respect_dnt: true,
    // Don't store cookies for 1 year (reduce tracking persistence)
    persistence: "localStorage+cookie",
    // Load lazily for better performance
    loaded: (ph) => {
      // In development, enable debug mode
      if (process.env.NODE_ENV === "development") {
        ph.debug();
      }
      console.log("[Analytics] PostHog initialized", enableRecording ? "(with recording)" : "");
    },
  });

  isInitialized = true;
}

/**
 * Check if PostHog is initialized
 */
export function isAnalyticsInitialized(): boolean {
  return isInitialized && !!POSTHOG_KEY;
}

// ============================================================
// EVENT TRACKING
// ============================================================

/**
 * Track a custom event
 *
 * @param eventName - Name of the event (e.g., "book_created")
 * @param properties - Optional properties to include
 */
export function trackEvent(
  eventName: string,
  properties?: Record<string, unknown>
): void {
  if (!isInitialized || !POSTHOG_KEY) return;

  posthog.capture(eventName, properties);
}

/**
 * Track a page view with custom properties
 *
 * @param pageName - Name of the page (e.g., "Create Book")
 * @param properties - Optional properties
 */
export function trackPageView(
  pageName: string,
  properties?: Record<string, unknown>
): void {
  if (!isInitialized || !POSTHOG_KEY) return;

  posthog.capture("$pageview", {
    page_name: pageName,
    ...properties,
  });
}

/**
 * Track funnel progression
 *
 * @param funnelName - Name of the funnel (e.g., "create_book")
 * @param step - Current step (e.g., "step_1_choose_story")
 * @param properties - Optional properties
 */
export function trackFunnel(
  funnelName: string,
  step: string,
  properties?: Record<string, unknown>
): void {
  if (!isInitialized || !POSTHOG_KEY) return;

  posthog.capture(`${funnelName}_${step}`, {
    funnel: funnelName,
    funnel_step: step,
    ...properties,
  });
}

// ============================================================
// USER IDENTIFICATION
// ============================================================

/**
 * Identify a user with their ID and traits
 *
 * @param userId - Unique user ID
 * @param traits - User properties (email, name, etc.)
 */
export function identifyUser(
  userId: string,
  traits?: Record<string, unknown>
): void {
  if (!isInitialized || !POSTHOG_KEY) return;

  posthog.identify(userId, traits);
}

/**
 * Reset user identity (on logout)
 */
export function resetUser(): void {
  if (!isInitialized || !POSTHOG_KEY) return;

  posthog.reset();
}

/**
 * Set a user property
 *
 * @param property - Property name
 * @param value - Property value
 */
export function setUserProperty(
  property: string,
  value: unknown
): void {
  if (!isInitialized || !POSTHOG_KEY) return;

  posthog.people.set({ [property]: value });
}

// ============================================================
// FEATURE FLAGS (PostHog)
// ============================================================

/**
 * Check if a feature flag is enabled
 *
 * @param flagKey - Feature flag key
 * @returns boolean
 */
export function isFeatureEnabled(flagKey: string): boolean {
  if (!isInitialized || !POSTHOG_KEY) return false;

  return posthog.isFeatureEnabled(flagKey) ?? false;
}

/**
 * Get feature flag value (for multivariate flags)
 *
 * @param flagKey - Feature flag key
 * @returns The flag value or undefined
 */
export function getFeatureFlag(flagKey: string): string | boolean | undefined {
  if (!isInitialized || !POSTHOG_KEY) return undefined;

  return posthog.getFeatureFlag(flagKey);
}

// ============================================================
// PREDEFINED EVENTS
// ============================================================

/**
 * Track signup events
 */
export const signupEvents = {
  started: () => trackFunnel("signup", "started"),
  emailEntered: () => trackFunnel("signup", "email_entered"),
  completed: (method: "email" | "google") =>
    trackFunnel("signup", "completed", { method }),
};

/**
 * Track character creation events
 */
export const characterEvents = {
  uploadStarted: () => trackFunnel("character", "upload_started"),
  photoUploaded: () => trackFunnel("character", "photo_uploaded"),
  caricatureGenerated: (characterId: string) =>
    trackEvent("caricature_generated", { characterId }),
  characterCreated: (characterId: string, type: string) =>
    trackEvent("character_created", { characterId, characterType: type }),
};

/**
 * Track book creation events
 */
export const bookEvents = {
  storySelected: (storyId: string) =>
    trackFunnel("create_book", "story_selected", { storyId }),
  charactersAssigned: (count: number) =>
    trackFunnel("create_book", "characters_assigned", { characterCount: count }),
  artStyleSelected: (styleId: string) =>
    trackFunnel("create_book", "art_style_selected", { styleId }),
  bookCreated: (bookId: string, isCustom: boolean) =>
    trackEvent("book_created", { bookId, isCustomStory: isCustom }),
  generationStarted: (bookId: string, pageCount: number) =>
    trackEvent("generation_started", { bookId, pageCount }),
  generationCompleted: (bookId: string, duration: number) =>
    trackEvent("generation_completed", { bookId, durationMs: duration }),
};

/**
 * Track PDF/print events
 */
export const printEvents = {
  pdfPageVisited: (bookId: string) =>
    trackEvent("pdf_page_visited", { bookId }),
  pdfExported: (bookId: string, format: string) =>
    trackEvent("pdf_exported", { bookId, format }),
  printStarted: (bookId: string) =>
    trackEvent("print_started", { bookId }),
};

/**
 * Track purchase events
 */
export const purchaseEvents = {
  tokensViewed: () => trackFunnel("purchase", "tokens_viewed"),
  checkoutStarted: (tokenCount: number, priceId: string) =>
    trackFunnel("purchase", "checkout_started", { tokenCount, priceId }),
  checkoutCompleted: (tokenCount: number, amountUsd: number) =>
    trackEvent("purchase_completed", { tokenCount, amountUsd }),
};
