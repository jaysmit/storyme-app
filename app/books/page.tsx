"use client";

import { useState, useEffect, useRef, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import BookViewer from "@/components/BookViewer";
import { createClient } from "@/lib/supabase/client";
import { GENERATION_CONFIG, type PageStatus } from "@/lib/types";

interface PersonalizedPage {
  page_number: number;
  title: string;
  story_text: string;
}

interface TextOverlay {
  pageNumber: number;
  text: string;
  position: { x: number; y: number };
  fontSize: number;
  fontColor: string;
  backgroundColor: string;
  textAlign: "left" | "center" | "right";
  visible: boolean;
}

interface Book {
  id: string;
  status: string;
  preview_pages: { page_number: number; url: string; title?: string }[];
  page_statuses?: PageStatus[];
  personalized_pages?: PersonalizedPage[];
  text_overlays?: TextOverlay[];
  characters_snapshot?: { id: string; name: string; generated_image_url?: string }[];
  metadata?: {
    storySlug?: string;
    bookId?: string;
    artStyle?: string;
    characterCount?: number;
    // Custom story fields
    isCustomStory?: boolean;
    bookTitle?: string;
    script?: { pageNumber: number; title: string; storyText: string; imageDescription?: string }[];
  };
  generation_config?: {
    bookId?: string;
    expectedPageCount?: number;
    expectedPageIds?: string[];
  };
  created_at: string;
  purchased?: boolean; // If true, show full quality images
}

type BookCategory = "cover" | "book" | "generating" | "incomplete";

// Debug logging - set to false for production
const DEBUG_API = false;

function debugLog(action: string, data?: unknown) {
  if (DEBUG_API) {
    console.log(`[Books API] ${action}`, data ?? "");
  }
}

const storyTitles: Record<string, string> = {
  "dragon-castle-valley": "The Dragon of Castle Valley",
  "the-dragon-of-castle-valley": "The Dragon of Castle Valley",
  "fairy-glade": "The Fairy Glade",
  "the-fairy-glade": "The Fairy Glade",
  "grand-final-day": "Grand Final Day",
  "essendon-five": "Essendon Five",
  "cloud-ship": "Captain of the Cloud Ship",
  "captain-of-the-cloud-ship": "Captain of the Cloud Ship",
  "super-squad": "The Super Squad and the Sorceress",
  "the-super-squad-and-the-sorceress": "The Super Squad and the Sorceress",
  "galaxy-road-trip": "The Great Galaxy Road Trip",
  "the-great-galaxy-road-trip": "The Great Galaxy Road Trip",
};

function getStoryTitle(book: Book): string {
  // Custom story books have their title in metadata
  const metadata = book.metadata as { isCustomStory?: boolean; bookTitle?: string; bookId?: string; storySlug?: string } | undefined;
  if (metadata?.isCustomStory && metadata?.bookTitle) {
    return metadata.bookTitle;
  }
  const slug = metadata?.bookId || metadata?.storySlug || "";
  return storyTitles[slug] || "Custom Story";
}

// Check if a book is a custom story
function isCustomStoryBook(book: Book): boolean {
  const metadata = book.metadata as { isCustomStory?: boolean } | undefined;
  return metadata?.isCustomStory === true;
}

// Determine which category a book belongs to
function categorizeBook(book: Book): BookCategory {
  // For custom stories, primarily trust preview_pages over page_statuses
  // since page_statuses might be out of sync
  if (isCustomStoryBook(book)) {
    const script = book.metadata?.script || [];
    const expectedPageCount = script.length; // Cover (0) + interior pages
    const actualPageCount = book.preview_pages?.length || 0;
    const pageStatuses = book.page_statuses || [];

    // Check if all pages in page_statuses are completed
    const allPagesCompleted = pageStatuses.length > 0 &&
      pageStatuses.every((p) => p.status === "completed");

    // If status is completed OR all pages are done, it's a book
    if (book.status === "completed" || (allPagesCompleted && actualPageCount >= expectedPageCount)) {
      return "book";
    }

    // If status is generating and NOT all pages are done, it's generating
    if (book.status === "generating_full" || book.status === "generating") {
      return "generating";
    }

    // If we have preview_pages with images, consider it a book
    if (actualPageCount >= expectedPageCount && actualPageCount > 0) {
      return "book";
    }

    // Otherwise show as incomplete
    if (book.status === "incomplete" || actualPageCount < expectedPageCount) {
      return "incomplete";
    }

    return "generating";
  }

  // Completed books - only fully complete books
  if (book.status === "completed" || book.status === "purchased") {
    // Double-check: verify no failed/missing pages
    if (book.page_statuses && book.page_statuses.length > 0) {
      const hasIssues = book.page_statuses.some(
        (p) => p.status === "failed" || p.status === "pending"
      );
      if (hasIssues) {
        // Book was incorrectly marked complete - show as incomplete
        return "incomplete";
      }

      // Check if page count matches expected (from generation_config)
      const expectedCount = book.generation_config?.expectedPageCount;
      const completedCount = book.page_statuses.filter((p) => p.status === "completed").length;
      if (expectedCount && completedCount < expectedCount) {
        // Missing pages - show as incomplete
        return "incomplete";
      }

      // Check if preview_pages matches expected count
      // Use expectedCount as reference (not page_statuses which may have duplicates like "cover" + "page-0")
      const previewPagesCount = book.preview_pages?.length || 0;
      if (expectedCount && previewPagesCount < expectedCount) {
        // Some pages not yet in preview_pages
        return "incomplete";
      }
    }
    return "book";
  }

  // Explicit incomplete status
  if (book.status === "incomplete") {
    return "incomplete";
  }

  // Check for generating status or any incomplete pages
  const isGeneratingStatus = book.status === "generating" || book.status === "generating_full";

  if (book.page_statuses && book.page_statuses.length > 0) {
    const failedOrMissing = book.page_statuses.filter(
      (p) => p.status === "failed" || p.status === "pending"
    );
    const generating = book.page_statuses.filter(
      (p) => p.status === "generating"
    );

    // Check if generating pages are actually stuck (claim expired - 5+ minutes)
    const activelyGenerating = generating.filter((p) => {
      if (!p.claimedAt) return false;
      const claimAge = Date.now() - new Date(p.claimedAt).getTime();
      return claimAge < GENERATION_CONFIG.CLAIM_TIMEOUT_MS;
    });

    // If pages are ACTIVELY generating (not stuck), show as generating
    if (activelyGenerating.length > 0) return "generating";

    // If pages are stuck in "generating" status, treat them as needing retry
    const stuckGenerating = generating.length - activelyGenerating.length;
    if (stuckGenerating > 0 && isGeneratingStatus) {
      // Still has work to do - show as generating so trigger can fix it
      return "generating";
    }

    // Separate failed from pending - failed pages can be retried manually
    const failedPages = book.page_statuses.filter((p) => p.status === "failed");
    const pendingPages = book.page_statuses.filter((p) => p.status === "pending");

    // If pages failed but nothing is pending or generating, show as incomplete
    // so user can manually retry the failed pages
    if (failedPages.length > 0 && pendingPages.length === 0 && generating.length === 0) {
      return "incomplete";
    }

    // If has generating status with pending work (not just failed)
    if (isGeneratingStatus && pendingPages.length > 0) return "generating";

    // If status is generating_full but all pages are either completed or failed
    // and no pending pages, this is incomplete or complete
    if (isGeneratingStatus && pendingPages.length === 0 && generating.length === 0) {
      // All pages have resolved (completed or failed)
      const allComplete = book.page_statuses.every((p) => p.status === "completed");
      return allComplete ? "book" : "incomplete";
    }
  }

  // If it has generating status but no page_statuses yet, still generating
  if (isGeneratingStatus) return "generating";

  // Check if cover is missing (draft book with no cover = cover being generated)
  const hasCover = book.preview_pages?.some((p) => p.page_number === 0);
  if (book.status === "draft" && !hasCover) {
    return "generating";
  }

  // Everything else is a cover (preview_ready, cover_approved, draft with cover - ready to generate full book)
  return "cover";
}

function BookCard({
  book,
  category,
  onDelete,
  onPreview,
  isAdmin = false,
}: {
  book: Book;
  category: BookCategory;
  onDelete: (id: string) => void;
  onPreview: (book: Book, category: BookCategory) => void;
  isAdmin?: boolean;
}) {
  // Only admin can preview actively generating books
  // But incomplete books (with failed pages) should be viewable by everyone so they can retry
  const canPreview = category !== "generating" || isAdmin;
  const storyTitle = getStoryTitle(book);
  const coverUrl = book.preview_pages?.find((p) => p.page_number === 0)?.url;
  const characterCount = book.metadata?.characterCount || book.characters_snapshot?.length || 0;
  const pageCount = book.preview_pages?.length || 0;

  // Get status badge based on category
  const getStatusBadge = () => {
    if (category === "incomplete") {
      const failedCount = book.page_statuses?.filter((p) => p.status === "failed").length || 0;
      const pendingCount = book.page_statuses?.filter((p) => p.status === "pending").length || 0;
      const totalMissing = failedCount + pendingCount;
      return {
        label: `${totalMissing} page${totalMissing !== 1 ? "s" : ""} missing`,
        color: "text-red-400",
        bgColor: "bg-red-500/20"
      };
    }
    if (category === "generating") {
      const failedCount = book.page_statuses?.filter((p) => p.status === "failed").length || 0;
      const pendingCount = book.page_statuses?.filter((p) => p.status === "pending").length || 0;
      const generatingCount = book.page_statuses?.filter((p) => p.status === "generating").length || 0;

      if (failedCount > 0) {
        return { label: `${failedCount} failed`, color: "text-red-400", bgColor: "bg-red-500/20" };
      }
      if (generatingCount > 0) {
        return { label: "Generating...", color: "text-amber-400", bgColor: "bg-amber-500/20" };
      }
      if (pendingCount > 0) {
        return { label: `${pendingCount} pending`, color: "text-amber-400", bgColor: "bg-amber-500/20" };
      }
      return { label: "In Progress", color: "text-amber-400", bgColor: "bg-amber-500/20" };
    }
    if (category === "book") {
      return { label: "Complete", color: "text-green-400", bgColor: "bg-green-500/20" };
    }
    // Cover
    return { label: "Cover Ready", color: "text-accent-teal", bgColor: "bg-accent-teal/20" };
  };

  const status = getStatusBadge();

  return (
    <div className={`bg-brand-purple-light border border-brand-purple-muted rounded-2xl overflow-hidden group ${canPreview ? "hover:border-accent-gold/50" : ""} transition-colors`}>
      {/* Cover preview - clickable to open preview modal (admin only for generating) */}
      <button
        onClick={() => canPreview && onPreview(book, category)}
        disabled={!canPreview}
        className={`aspect-[4/3] w-full bg-gradient-to-br from-[#6B5BB0] to-[#1E1B4B] relative overflow-hidden ${canPreview ? "cursor-pointer" : "cursor-not-allowed"}`}
      >
        {coverUrl ? (
          <img
            src={coverUrl}
            alt={storyTitle}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-6xl">📚</span>
          </div>
        )}
        {/* Play/preview overlay on hover - only show if can preview */}
        {canPreview ? (
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
            <div className="opacity-0 group-hover:opacity-100 transition-opacity">
              <div className="w-16 h-16 rounded-full bg-white/90 flex items-center justify-center shadow-lg">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1E1B4B" strokeWidth="2">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </div>
            </div>
          </div>
        ) : (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
            <div className="text-center px-4">
              <div className="w-12 h-12 mx-auto mb-2 border-4 border-accent-gold border-t-transparent rounded-full animate-spin" />
              <p className="text-white/80 text-sm font-medium">Creating your book...</p>
              <p className="text-white/60 text-xs mt-1">Check back soon!</p>
            </div>
          </div>
        )}

        {/* Status badge */}
        <div className={`absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-bold ${status.bgColor} ${status.color} flex items-center gap-1.5`}>
          {(category === "generating" || status.label === "Generating...") && (
            <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
          )}
          {status.label}
        </div>

        {/* Character avatars - show all (up to 5) */}
        {book.characters_snapshot && book.characters_snapshot.length > 0 && (
          <div className="absolute bottom-3 left-3 flex -space-x-2">
            {book.characters_snapshot.slice(0, 5).map((char, i) => (
              <div
                key={char.id}
                className="w-8 h-8 rounded-full border-2 border-brand-dark overflow-hidden bg-brand-purple"
                style={{ zIndex: 5 - i }}
              >
                {char.generated_image_url ? (
                  <img
                    src={char.generated_image_url}
                    alt={char.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs">
                    {char.name.charAt(0)}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </button>

      {/* Info */}
      <div className="p-4">
        <h3 className="text-lg font-black text-white mb-1 truncate">{storyTitle}</h3>
        <p className="text-sm text-text-muted mb-4">
          {characterCount} character{characterCount !== 1 ? "s" : ""} • {pageCount} page{pageCount !== 1 ? "s" : ""}
        </p>

        <div className="flex gap-2">
          {category === "cover" && (
            <>
              <Link
                href={`/create?book=${book.id}`}
                className="flex-1 px-4 py-2.5 bg-accent-gold text-brand-dark font-bold rounded-full text-center hover:bg-accent-gold-light transition-colors text-sm"
              >
                Generate Book
              </Link>
              <button
                onClick={() => onPreview(book, category)}
                className="px-4 py-2.5 border border-brand-purple-muted text-text-muted font-bold rounded-full hover:border-accent-gold hover:text-white transition-colors text-sm"
              >
                Preview
              </button>
            </>
          )}
          {category === "book" && (
            <>
              <Link
                href={`/book/${book.id}/print`}
                className="flex-1 px-4 py-2.5 bg-accent-gold text-brand-dark font-bold rounded-full text-center hover:bg-accent-gold-light transition-colors text-sm"
              >
                Print Book
              </Link>
              <button
                onClick={() => onPreview(book, category)}
                className="px-4 py-2.5 border border-brand-purple-muted text-text-muted font-bold rounded-full hover:border-accent-gold hover:text-white transition-colors text-sm"
              >
                Preview
              </button>
            </>
          )}
          {category === "generating" && (
            <>
              <button
                onClick={() => onPreview(book, category)}
                className="flex-1 px-4 py-2.5 bg-amber-500 text-brand-dark font-bold rounded-full text-center hover:bg-amber-400 transition-colors text-sm"
              >
                View Progress
              </button>
            </>
          )}
          {category === "incomplete" && (
            <>
              <button
                onClick={() => onPreview(book, category)}
                className="flex-1 px-4 py-2.5 bg-red-500 text-white font-bold rounded-full text-center hover:bg-red-400 transition-colors text-sm"
              >
                Recover Pages
              </button>
            </>
          )}
          <button
            onClick={() => onDelete(book.id)}
            className="w-10 h-10 rounded-full bg-brand-purple-muted text-text-muted hover:bg-red-500/30 hover:text-red-400 transition-colors flex items-center justify-center shrink-0"
            title="Delete"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 6h18M8 6V4h8v2M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}

function BooksPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewBook, setPreviewBook] = useState<Book | null>(null);
  const [previewCategory, setPreviewCategory] = useState<BookCategory>("cover");
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewPages, setPreviewPages] = useState<{ page_number: number; url: string; title: string; story_text?: string }[]>([]);
  const [previewOverlays, setPreviewOverlays] = useState<TextOverlay[]>([]);
  const [missingPages, setMissingPages] = useState<PageStatus[]>([]);

  // Countdown modal state - shown when a new book starts generating
  // Use localStorage to persist dismissed state across page reloads
  const [showCountdownModal, setShowCountdownModal] = useState(false);
  const [countdownSeconds, setCountdownSeconds] = useState(120);
  const [countdownBookTitle, setCountdownBookTitle] = useState("");
  // Initialize with empty array to avoid hydration mismatch
  // localStorage is read in useEffect after hydration
  const [countdownDismissed, setCountdownDismissed] = useState<string[]>([]);
  const [autoPreviewHandled, setAutoPreviewHandled] = useState(false);
  const [regenerating, setRegenerating] = useState<Set<string>>(new Set());
  const [regenerationErrors, setRegenerationErrors] = useState<Record<string, string>>({});

  // Admin status for viewing generating books
  const [isAdmin, setIsAdmin] = useState(false);

  // Refs for polling intervals
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const triggerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastTriggerRef = useRef<number>(0);
  const wasGeneratingRef = useRef<boolean>(false);

  // Check admin status
  useEffect(() => {
    const supabase = createClient();
    async function checkAdmin() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data, error } = await supabase
          .from("profiles")
          .select("is_admin")
          .eq("id", user.id)
          .maybeSingle();

        if (!error && data?.is_admin === true) {
          setIsAdmin(true);
        }
      } catch {
        // Ignore errors, default to non-admin
      }
    }
    checkAdmin();
  }, []);

  // Load dismissed book IDs from localStorage after hydration
  useEffect(() => {
    const dismissed = localStorage.getItem("countdownDismissed");
    if (dismissed) {
      try {
        const { bookIds, timestamp } = JSON.parse(dismissed);
        // Clear if older than 1 hour
        if (Date.now() - timestamp > 60 * 60 * 1000) {
          localStorage.removeItem("countdownDismissed");
        } else {
          setCountdownDismissed(bookIds as string[]);
        }
      } catch {
        // Invalid data, ignore
      }
    }
  }, []);

  // Check if any books need generation (generating or with pending pages)
  const hasGeneratingBooks = useCallback(() => {
    return books.some((book) => {
      const category = categorizeBook(book);
      if (category === "generating") return true;
      // Also check for cover being generated (draft without cover)
      if (book.status === "draft" && !book.preview_pages?.some((p) => p.page_number === 0)) return true;
      return false;
    });
  }, [books]);

  // Get books that need generation triggered
  const getBooksNeedingGeneration = useCallback(() => {
    return books.filter((book) => {
      // Only trigger for books actively generating full book
      if (book.status !== "generating_full" && book.status !== "incomplete") return false;

      // Check for pages that need work: pending, retrying, OR stuck generating
      const needsWork = book.page_statuses?.some((p) => {
        // Pending or retrying pages need triggering
        if (p.status === "pending" || p.status === "retrying") return true;

        // Stuck "generating" pages (claim expired) also need triggering
        // The trigger-generation endpoint will reset them to pending
        if (p.status === "generating") {
          if (!p.claimedAt) return true; // No claim = stuck
          const claimAge = Date.now() - new Date(p.claimedAt).getTime();
          return claimAge > GENERATION_CONFIG.CLAIM_TIMEOUT_MS;
        }

        return false;
      });

      return needsWork;
    });
  }, [books]);

  // Trigger generation for pending books
  const triggerPendingGeneration = useCallback(async () => {
    const booksToTrigger = getBooksNeedingGeneration();
    if (booksToTrigger.length === 0) return;

    // Don't trigger too frequently
    const now = Date.now();
    if (now - lastTriggerRef.current < GENERATION_CONFIG.TRIGGER_INTERVAL_MS) return;
    lastTriggerRef.current = now;

    debugLog(`Triggering generation for ${booksToTrigger.length} book(s)`);

    for (const book of booksToTrigger) {
      try {
        // Use different endpoint for custom story books
        const endpoint = isCustomStoryBook(book)
          ? "/api/custom-story/trigger-generation"
          : `/api/books/${book.id}/trigger-generation`;

        debugLog(`POST ${endpoint} (custom: ${isCustomStoryBook(book)})`);

        if (isCustomStoryBook(book)) {
          const res = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({
              bookId: book.id,
            }),
          });
          const data = await res.json();
          debugLog(`Trigger response for ${book.id}`, data);
        } else {
          const res = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({
              concurrency: GENERATION_CONFIG.DEFAULT_CONCURRENCY,
            }),
          });
          const data = await res.json();
          debugLog(`Trigger response for ${book.id}`, data);
        }
      } catch (error) {
        debugLog(`Failed to trigger generation for ${book.id}`, error);
      }
    }
  }, [getBooksNeedingGeneration]);

  // Initial fetch
  useEffect(() => {
    fetchBooks();
  }, []);

  // Compute whether we're generating (stable boolean, not a callback)
  const isGenerating = books.some((book) => {
    const category = categorizeBook(book);
    if (category === "generating") return true;
    if (book.status === "draft" && !book.preview_pages?.some((p) => p.page_number === 0)) return true;
    return false;
  });

  // Auto-refresh polling - ONLY depends on isGenerating and loading
  useEffect(() => {
    // Clear existing intervals
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
    if (triggerIntervalRef.current) {
      clearInterval(triggerIntervalRef.current);
      triggerIntervalRef.current = null;
    }

    if (isGenerating && !loading) {
      debugLog("Starting auto-refresh for generating books");

      // Poll for status updates
      pollIntervalRef.current = setInterval(() => {
        debugLog("Auto-refresh: fetching books");
        fetchBooks(true);
      }, GENERATION_CONFIG.POLL_INTERVAL_MS);

      // Trigger generation for pending pages
      triggerIntervalRef.current = setInterval(() => {
        triggerPendingGeneration();
      }, GENERATION_CONFIG.TRIGGER_INTERVAL_MS);

      // Also trigger immediately
      triggerPendingGeneration();
    }

    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      if (triggerIntervalRef.current) clearInterval(triggerIntervalRef.current);
    };
  }, [isGenerating, loading, fetchBooks, triggerPendingGeneration]);

  // Countdown modal show/hide - separate effect to avoid dependency loop
  useEffect(() => {
    if (isGenerating && !loading) {
      // Show modal for un-dismissed generating books
      const generatingBooks = books.filter(b => categorizeBook(b) === "generating");
      const undismissedGenerating = generatingBooks.filter(b => !countdownDismissed.includes(b.id));
      if (undismissedGenerating.length > 0 && !showCountdownModal) {
        const firstGenerating = undismissedGenerating[0];
        setCountdownBookTitle(getStoryTitle(firstGenerating));
        setShowCountdownModal(true);
        setCountdownSeconds(120);
      }
    } else if (!isGenerating && !loading) {
      // All books done - cleanup modal state
      setShowCountdownModal(false);
      setCountdownSeconds(120);
      // Clear localStorage
      if (typeof window !== "undefined") {
        localStorage.removeItem("countdownDismissed");
      }
      // Only update state if not already empty to avoid re-render loop
      setCountdownDismissed(prev => prev.length > 0 ? [] : prev);

      // If we just transitioned from generating to not generating, do a final fetch
      // to ensure we have the latest completed status (handles race condition)
      if (wasGeneratingRef.current) {
        debugLog("Generation complete - final fetch to update status");
        // Small delay to allow server to finalize status
        setTimeout(() => {
          fetchBooks(true);
        }, 1000);
      }
    }

    // Track generating state for transition detection
    wasGeneratingRef.current = isGenerating;
    // NOTE: Intentionally NOT including showCountdownModal or countdownDismissed
    // to avoid dependency loop - this effect SETS these values
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGenerating, loading, books]);

  // Countdown timer effect
  useEffect(() => {
    if (!showCountdownModal || countdownSeconds <= 0) return;

    const timer = setInterval(() => {
      setCountdownSeconds(prev => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [showCountdownModal, countdownSeconds]);

  // Handle ?preview=bookId and ?new=bookId URL parameters
  useEffect(() => {
    if (loading || autoPreviewHandled || books.length === 0) return;

    const newBookId = searchParams.get("new");
    const previewId = searchParams.get("preview");

    // If ?new=bookId is present, this is a new book from create page
    // Show countdown instead of opening preview
    if (newBookId) {
      const newBook = books.find((b) => b.id === newBookId);
      if (newBook) {
        const category = categorizeBook(newBook);
        // If the book is generating, show countdown modal for it
        if (category === "generating") {
          setCountdownBookTitle(getStoryTitle(newBook));
          setShowCountdownModal(true);
          setCountdownSeconds(120);
        }
      }
      // Clear the URL param
      router.replace("/books", { scroll: false });
      setAutoPreviewHandled(true);
      return;
    }

    // Handle ?preview=bookId - but DON'T auto-open if book is generating
    if (previewId) {
      const bookToPreview = books.find((b) => b.id === previewId);
      if (bookToPreview) {
        const category = categorizeBook(bookToPreview);
        // Don't auto-open preview for generating books - let them see the countdown
        if (category !== "generating") {
          openPreview(bookToPreview, category);
        }
        router.replace("/books", { scroll: false });
      }
      setAutoPreviewHandled(true);
    }
  }, [loading, books, searchParams, autoPreviewHandled]);

  async function openPreview(book: Book, category: BookCategory) {
    debugLog(`Opening preview for book ${book.id.slice(0, 8)}...`, { category, status: book.status });
    setPreviewBook(book);
    setPreviewCategory(category);
    setPreviewLoading(true);
    setMissingPages([]);
    setRegenerationErrors({});

    setPreviewOverlays(book.text_overlays || []);

    // For incomplete books, run reconciliation to identify all missing pages
    // Skip for custom stories - they don't have blueprints
    const isCustom = isCustomStoryBook(book);
    if (!isCustom && (category === "incomplete" || book.status === "incomplete" || book.status === "completed")) {
      try {
        debugLog(`Reconciling book ${book.id.slice(0, 8)}...`);
        const reconcileRes = await fetch(`/api/books/${book.id}/reconcile`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ autoFix: true, prepareMissingForRetry: true }),
        });
        const reconcileData = await reconcileRes.json();
        debugLog(`Reconciliation result`, reconcileData);

        if (reconcileRes.ok && reconcileData.recoverablePages?.length > 0) {
          // Update missing pages from reconciliation
          setMissingPages(reconcileData.recoverablePages.map((p: { pageId: string; pageNumber: number; status: string }) => ({
            pageId: p.pageId,
            pageNumber: p.pageNumber,
            status: p.status as "failed" | "pending" | "generating",
            retryCount: 0,
          })));
        }

        // Refresh book data after reconciliation
        const bookRes = await fetch(`/api/books/${book.id}`);
        if (bookRes.ok) {
          const bookData = await bookRes.json();
          book = bookData.book;
          setPreviewBook(bookData.book);
        }
      } catch (err) {
        debugLog(`Reconciliation failed`, err);
      }
    }

    // Check for incomplete pages (failed, pending, OR stuck in generating)
    if (book.page_statuses && book.page_statuses.length > 0) {
      const incomplete = book.page_statuses.filter(
        (p) => p.status === "failed" || p.status === "pending" || p.status === "generating"
      );
      // Log stuck generating pages
      const stuckGenerating = book.page_statuses.filter((p) => p.status === "generating");
      if (stuckGenerating.length > 0) {
        debugLog(`Found ${stuckGenerating.length} pages stuck in "generating" status`,
          stuckGenerating.map((p) => `Page ${p.pageNumber}`));
      }
      setMissingPages(incomplete);
    }

    // Build pages array with images
    const pages = (book.preview_pages || []).map((p) => ({
      page_number: p.page_number,
      url: p.url,
      title: p.title || `Page ${p.page_number}`,
      story_text: undefined as string | undefined,
    }));

    // For custom stories, get story text from metadata.script
    if (isCustom) {
      const customMetadata = book.metadata as { script?: { pageNumber: number; title: string; storyText: string }[] };
      if (customMetadata?.script) {
        for (const page of pages) {
          const scriptPage = customMetadata.script.find((sp) => sp.pageNumber === page.page_number);
          if (scriptPage) {
            page.title = scriptPage.title;
            page.story_text = scriptPage.storyText;
          }
        }
      }
      setPreviewPages(pages);
      setPreviewLoading(false);
      return;
    }

    // If book has personalized pages, merge the story text
    if (book.personalized_pages && book.personalized_pages.length > 0) {
      for (const page of pages) {
        const personalizedPage = book.personalized_pages.find((pp) => pp.page_number === page.page_number);
        if (personalizedPage) {
          page.title = personalizedPage.title;
          page.story_text = personalizedPage.story_text;
        }
      }
      setPreviewPages(pages);
      setPreviewLoading(false);
      return;
    }

    // Try to fetch story text from API
    try {
      debugLog(`GET /api/books/${book.id}/story-text`);
      const res = await fetch(`/api/books/${book.id}/story-text`);
      const data = await res.json();
      debugLog(`GET story-text response`, { status: res.status, format: data.format, pageCount: data.pages?.length });
      if (res.ok && data.format === "v2" && data.pages) {
        for (const page of pages) {
          const storyPage = data.pages.find((sp: PersonalizedPage) => sp.page_number === page.page_number);
          if (storyPage) {
            page.title = storyPage.title;
            page.story_text = storyPage.story_text;
          }
        }
      }
    } catch (err) {
      debugLog(`GET story-text failed`, err);
      console.error("Failed to fetch story text:", err);
    }

    setPreviewPages(pages);
    setPreviewLoading(false);
  }

  function closePreview() {
    setPreviewBook(null);
    setPreviewPages([]);
    setPreviewOverlays([]);
    setMissingPages([]);
  }

  async function fetchBooks(isAutoRefresh = false) {
    if (!isAutoRefresh) {
      setLoading(true);
    }
    debugLog("GET /api/books - fetching books", { isAutoRefresh });
    try {
      const res = await fetch("/api/books");

      // Handle auth errors silently (user signed out)
      if (res.status === 401) {
        debugLog("GET /api/books - unauthorized (user signed out)");
        // Clear intervals to stop polling
        if (pollIntervalRef.current) {
          clearInterval(pollIntervalRef.current);
          pollIntervalRef.current = null;
        }
        if (triggerIntervalRef.current) {
          clearInterval(triggerIntervalRef.current);
          triggerIntervalRef.current = null;
        }
        setBooks([]);
        return;
      }

      const data = await res.json();
      debugLog("GET /api/books - response", { status: res.status, bookCount: data.books?.length });
      if (res.ok) {
        // Log each book's status for debugging
        data.books?.forEach((book: Book) => {
          const pageStats = book.page_statuses || [];
          const failedPages = pageStats.filter((p) => p.status === "failed");
          const pendingPages = pageStats.filter((p) => p.status === "pending");
          const generatingPages = pageStats.filter((p) => p.status === "generating");
          debugLog(`Book ${book.id.slice(0, 8)}...`, {
            status: book.status,
            category: categorizeBook(book),
            pages: pageStats.length,
            failed: failedPages.length,
            pending: pendingPages.length,
            generating: generatingPages.length,
            failedDetails: failedPages.map((p) => ({ page: p.pageNumber, error: p.error })),
          });
        });
        setBooks(data.books || []);
      } else {
        debugLog("GET /api/books - error response", data);
      }
    } catch (error) {
      debugLog("GET /api/books - exception", error);
      console.error("Failed to fetch books:", error);
    }
    if (!isAutoRefresh) {
      setLoading(false);
    }
  }

  // Regenerate a single page with timeout
  async function regeneratePage(bookId: string, pageId: string, pageNumber: number) {
    const startTime = Date.now();
    debugLog(`Regenerating page ${pageNumber} (${pageId}) for book ${bookId.slice(0, 8)}...`);

    setRegenerating((prev) => new Set(prev).add(pageId));
    setRegenerationErrors((prev) => {
      const updated = { ...prev };
      delete updated[pageId];
      return updated;
    });

    // Client-side timeout for the entire operation (4 minutes)
    const CLIENT_TIMEOUT_MS = 240000;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      controller.abort();
      debugLog(`Client timeout for page ${pageNumber} after ${CLIENT_TIMEOUT_MS / 1000}s`);
    }, CLIENT_TIMEOUT_MS);

    try {
      // Step 1: Reset page to pending via retry-page endpoint
      debugLog(`POST /api/books/${bookId}/retry-page`, { pageId });
      const retryRes = await fetch(`/api/books/${bookId}/retry-page`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pageId }),
        signal: controller.signal,
      });
      const retryData = await retryRes.json();
      debugLog(`POST retry-page response`, { status: retryRes.status, data: retryData });

      if (!retryRes.ok) {
        throw new Error(retryData.error || "Failed to reset page");
      }

      // Step 2: Trigger page generation (this is the long-running call)
      // Check if this is a custom story - use different endpoint
      const targetBook = books.find(b => b.id === bookId) || previewBook;
      const isCustom = targetBook ? isCustomStoryBook(targetBook) : false;

      const generateEndpoint = isCustom
        ? `/api/custom-story/generate-page`
        : `/api/books/${bookId}/generate-page`;

      debugLog(`POST ${generateEndpoint}`, { pageId, isCustom, note: "This may take 1-3 minutes..." });
      const genRes = await fetch(generateEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isCustom ? { bookId, pageId, pageNumber } : { pageId }),
        signal: controller.signal,
      });

      const elapsed = Math.round((Date.now() - startTime) / 1000);
      let genData;
      try {
        genData = await genRes.json();
      } catch {
        // Response might not be JSON if server crashed
        throw new Error(`Server returned non-JSON response (status ${genRes.status}) after ${elapsed}s`);
      }
      debugLog(`POST generate-page response`, { status: genRes.status, elapsed: `${elapsed}s`, data: genData });

      if (!genRes.ok) {
        throw new Error(genData.error || `Generation failed (status ${genRes.status})`);
      }

      // Success - refresh books list and update preview
      debugLog(`Page ${pageNumber} regenerated successfully in ${elapsed}s`, { url: genData.url });
      await fetchBooks();

      // Update preview if this book is currently being previewed
      if (previewBook?.id === bookId) {
        // Refresh the book data
        const bookRes = await fetch(`/api/books/${bookId}`);
        if (bookRes.ok) {
          const bookData = await bookRes.json();
          openPreview(bookData.book, previewCategory);
        }
      }
    } catch (error) {
      const elapsed = Math.round((Date.now() - startTime) / 1000);
      let errorMsg: string;

      if (error instanceof Error) {
        if (error.name === "AbortError") {
          errorMsg = `Request timed out after ${elapsed}s - check Vercel logs for details`;
        } else {
          errorMsg = error.message;
        }
      } else {
        errorMsg = "Unknown error";
      }

      debugLog(`Regeneration failed for page ${pageNumber} after ${elapsed}s`, { error: errorMsg });
      setRegenerationErrors((prev) => ({ ...prev, [pageId]: errorMsg }));
    } finally {
      clearTimeout(timeoutId);
      setRegenerating((prev) => {
        const updated = new Set(prev);
        updated.delete(pageId);
        return updated;
      });
    }
  }

  // Regenerate all failed/pending pages
  async function regenerateAllMissing(bookId: string) {
    debugLog(`Regenerating all missing pages for book ${bookId.slice(0, 8)}...`);

    for (const page of missingPages) {
      await regeneratePage(bookId, page.pageId, page.pageNumber);
    }
  }

  async function deleteBook(id: string) {
    if (!confirm("Are you sure you want to delete this book?")) return;

    debugLog(`DELETE /api/books/${id}`);
    try {
      const res = await fetch(`/api/books/${id}`, { method: "DELETE" });
      debugLog(`DELETE response`, { status: res.status });
      if (res.ok) {
        setBooks((prev) => prev.filter((b) => b.id !== id));
        if (previewBook?.id === id) {
          closePreview();
        }
      } else {
        const data = await res.json();
        debugLog(`DELETE failed`, data);
      }
    } catch (error) {
      debugLog(`DELETE exception`, error);
      console.error("Failed to delete book:", error);
    }
  }

  // Categorize all books
  const covers = books.filter((b) => categorizeBook(b) === "cover");
  const completedBooks = books.filter((b) => categorizeBook(b) === "book");
  const generatingBooks = books.filter((b) => categorizeBook(b) === "generating");
  const incompleteBooks = books.filter((b) => categorizeBook(b) === "incomplete");

  return (
    <div className="min-h-screen bg-brand-dark flex flex-col">
      <Header theme="dark" />

      <main className="flex-1 py-12 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex justify-between items-center mb-10">
            <div>
              <h1 className="text-4xl font-black text-white mb-2">My Books</h1>
              <p className="text-lg text-text-muted">
                Your personalized storybooks and covers.
              </p>
            </div>
            <Link
              href="/create"
              className="px-6 py-3 bg-accent-gold text-brand-dark font-extrabold rounded-full hover:bg-accent-gold-light transition-colors flex items-center gap-2"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M12 5v14M5 12h14" />
              </svg>
              New Book
            </Link>
          </div>

          {loading ? (
            <div className="text-center py-20">
              <div className="w-12 h-12 border-4 border-accent-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-text-muted">Loading your books...</p>
            </div>
          ) : books.length === 0 ? (
            <div className="text-center py-16 bg-brand-purple-light border border-brand-purple-muted rounded-3xl">
              <div className="text-6xl mb-4">📚</div>
              <h2 className="text-2xl font-black text-white mb-2">No books yet</h2>
              <p className="text-text-muted mb-8 max-w-md mx-auto">
                Create your first personalized storybook featuring your family as the heroes!
              </p>

              {/* How it works steps */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-2xl mx-auto mb-8 px-4">
                <div className="p-4 bg-brand-dark/50 rounded-xl">
                  <div className="text-2xl mb-2">📸</div>
                  <p className="text-sm text-white font-medium">1. Upload photos</p>
                  <p className="text-xs text-text-muted">of your family members</p>
                </div>
                <div className="p-4 bg-brand-dark/50 rounded-xl">
                  <div className="text-2xl mb-2">📖</div>
                  <p className="text-sm text-white font-medium">2. Pick a story</p>
                  <p className="text-xs text-text-muted">or write your own</p>
                </div>
                <div className="p-4 bg-brand-dark/50 rounded-xl">
                  <div className="text-2xl mb-2">✨</div>
                  <p className="text-sm text-white font-medium">3. Generate</p>
                  <p className="text-xs text-text-muted">AI creates your book</p>
                </div>
              </div>

              <Link
                href="/create"
                className="inline-block bg-accent-gold text-brand-dark font-extrabold px-8 py-4 rounded-full hover:bg-accent-gold-light transition-colors"
              >
                Create Your First Book
              </Link>
            </div>
          ) : (
            <div className="space-y-12">
              {/* Incomplete Books Section - Needs Attention */}
              {incompleteBooks.length > 0 && (
                <section>
                  <div className="flex items-center gap-3 mb-6">
                    <h2 className="text-2xl font-black text-white">Needs Recovery</h2>
                    <span className="px-3 py-1 bg-red-500/20 text-red-400 rounded-full text-sm font-bold">
                      {incompleteBooks.length}
                    </span>
                  </div>
                  <p className="text-text-muted mb-6">
                    These books have missing or failed pages that can be regenerated.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {incompleteBooks.map((book) => (
                      <BookCard
                        key={book.id}
                        book={book}
                        category="incomplete"
                        onDelete={deleteBook}
                        onPreview={openPreview}
                        isAdmin={isAdmin}
                      />
                    ))}
                  </div>
                </section>
              )}

              {/* Covers Section */}
              {covers.length > 0 && (
                <section>
                  <div className="flex items-center gap-3 mb-6">
                    <h2 className="text-2xl font-black text-white">Covers</h2>
                    <span className="px-3 py-1 bg-accent-teal/20 text-accent-teal rounded-full text-sm font-bold">
                      {covers.length}
                    </span>
                  </div>
                  <p className="text-text-muted mb-6">
                    Cover previews ready. Generate the full book when you&apos;re happy with the cover.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {covers.map((book) => (
                      <BookCard
                        key={book.id}
                        book={book}
                        category="cover"
                        onDelete={deleteBook}
                        onPreview={openPreview}
                        isAdmin={isAdmin}
                      />
                    ))}
                  </div>
                </section>
              )}

              {/* Completed Books Section */}
              {completedBooks.length > 0 && (
                <section>
                  <div className="flex items-center gap-3 mb-6">
                    <h2 className="text-2xl font-black text-white">Books</h2>
                    <span className="px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-sm font-bold">
                      {completedBooks.length}
                    </span>
                  </div>
                  <p className="text-text-muted mb-6">
                    Completed storybooks ready to print.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {completedBooks.map((book) => (
                      <BookCard
                        key={book.id}
                        book={book}
                        category="book"
                        onDelete={deleteBook}
                        onPreview={openPreview}
                        isAdmin={isAdmin}
                      />
                    ))}
                  </div>
                </section>
              )}

              {/* Generating Section - books still generating or with missing pages */}
              {generatingBooks.length > 0 && (
                <section>
                  <div className="flex items-center gap-3 mb-6">
                    <h2 className="text-2xl font-black text-white">Generating</h2>
                    <span className="px-3 py-1 bg-amber-500/20 text-amber-400 rounded-full text-sm font-bold">
                      {generatingBooks.length}
                    </span>
                  </div>
                  <p className="text-text-muted mb-6">
                    Books currently generating or with pages that need attention.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {generatingBooks.map((book) => (
                      <BookCard
                        key={book.id}
                        book={book}
                        category="generating"
                        onDelete={deleteBook}
                        onPreview={openPreview}
                        isAdmin={isAdmin}
                      />
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      </main>

      <Footer />

      {/* Preview Modal */}
      {previewBook && (
        <div className="fixed inset-0 z-50 bg-black/80 overflow-auto p-4">
          <div className="max-w-5xl mx-auto">
            {previewLoading ? (
              <div className="bg-brand-purple-light rounded-3xl p-12 text-center">
                <div className="w-12 h-12 border-4 border-accent-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                <p className="text-text-muted">Loading preview...</p>
              </div>
            ) : (
              <BookViewer
                pages={previewPages}
                title={getStoryTitle(previewBook)}
                onClose={closePreview}
                textOverlays={previewOverlays}
                bookId={previewBook.id}
                showActions={true}
                bookCategory={previewCategory}
                pageStatuses={previewBook.page_statuses || []}
                onRetryPage={(pageId, pageNumber) => regeneratePage(previewBook.id, pageId, pageNumber)}
                regeneratingPages={regenerating}
                onRegenerateAll={missingPages.length > 0 ? () => regenerateAllMissing(previewBook.id) : undefined}
                isRegenerating={regenerating.size > 0}
                purchased={previewBook.purchased ?? false}
              />
            )}
          </div>
        </div>
      )}

      {/* Generation Countdown Modal */}
      {showCountdownModal && (
        <div className="fixed inset-0 z-40 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-brand-purple-light border border-brand-purple-muted rounded-3xl p-8 max-w-md w-full text-center relative">
            {/* Close button */}
            <button
              onClick={() => {
                setShowCountdownModal(false);
                // Add all currently generating book IDs to dismissed list
                const generatingBooks = books.filter(b => categorizeBook(b) === "generating");
                const dismissedIds = generatingBooks.map(b => b.id);
                setCountdownDismissed(dismissedIds);
                // Persist to localStorage
                localStorage.setItem("countdownDismissed", JSON.stringify({
                  bookIds: dismissedIds,
                  timestamp: Date.now()
                }));
                setCountdownSeconds(120);
              }}
              className="absolute top-4 right-4 p-2 rounded-lg hover:bg-brand-purple-muted transition-colors text-text-muted hover:text-white"
              title="Close"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>

            {/* Spinning loader */}
            <div className="w-20 h-20 border-4 border-accent-gold border-t-transparent rounded-full animate-spin mx-auto mb-6" />

            <h2 className="text-2xl font-black text-white mb-2">
              Generating Your Book
            </h2>
            {countdownBookTitle && (
              <p className="text-accent-gold font-bold mb-4">{countdownBookTitle}</p>
            )}

            {/* Countdown */}
            <div className="bg-brand-dark rounded-2xl p-4 mb-6">
              <div className="flex items-center justify-center gap-2 mb-2">
                <svg className="w-4 h-4 text-accent-gold" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                <p className="text-accent-gold text-sm font-medium">Keep this tab open</p>
              </div>
              <div className="text-4xl font-black text-white">
                {Math.floor(countdownSeconds / 60)}:{(countdownSeconds % 60).toString().padStart(2, '0')}
              </div>
              <p className="text-xs text-text-muted mt-2">
                {countdownSeconds > 0 ? "Estimated time remaining" : "Taking longer than expected..."}
              </p>
            </div>

            <div className="text-sm text-text-muted space-y-2">
              <p>
                <span className="text-white font-medium">Generation is fastest</span> when you keep this browser tab open.
              </p>
              <p className="text-xs">
                You can minimize or switch tabs, but don&apos;t close the browser. We&apos;ll notify you when it&apos;s ready!
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Wrap in Suspense for useSearchParams
export default function BooksPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-brand-dark flex flex-col">
        <Header theme="dark" />
        <main className="flex-1 py-12 px-6">
          <div className="max-w-6xl mx-auto text-center py-20">
            <div className="w-12 h-12 border-4 border-accent-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-text-muted">Loading your books...</p>
          </div>
        </main>
        <Footer />
      </div>
    }>
      <BooksPageContent />
    </Suspense>
  );
}
