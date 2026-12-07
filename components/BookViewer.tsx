"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { type PageStatus } from "@/lib/types";
import BugReportModal from "./BugReportModal";

interface Page {
  page_number: number;
  url: string;
  title: string;
  story_text?: string;
  locked?: boolean;
}

interface TextOverlay {
  pageNumber: number;
  text: string;
  position: { x: number; y: number }; // percentage from top-left
  fontSize: number;
  fontColor: string;
  backgroundColor: string;
  textAlign: "left" | "center" | "right";
  visible: boolean;
}

// Default overlay styling for pages without custom overlays
const DEFAULT_OVERLAY_STYLE = {
  position: { x: 50, y: 85 }, // Center bottom
  fontSize: 18,
  fontColor: "#FFFFFF",
  backgroundColor: "rgba(0,0,0,0.7)",
  textAlign: "center" as const,
  visible: true,
};

type BookCategory = "cover" | "book" | "generating" | "incomplete";

interface BookViewerProps {
  pages: Page[];
  title: string;
  onClose?: () => void;
  isGenerating?: boolean;
  generatingProgress?: number;
  onMinimize?: () => void;
  generationStartTime?: number;
  textOverlays?: TextOverlay[];
  bookId?: string; // For edit/view links
  showActions?: boolean; // Show action bar at bottom
  bookCategory?: BookCategory; // Type of book for action buttons
  pageStatuses?: PageStatus[]; // For showing generation status on thumbnails
  onRetryPage?: (pageId: string, pageNumber: number) => void; // Callback to retry a failed page
  regeneratingPages?: Set<string>; // Pages currently being regenerated
  onRegenerateAll?: () => void; // Callback to regenerate all missing pages
  isRegenerating?: boolean; // Whether regeneration is in progress
  purchased?: boolean; // If false, show watermarked low-res previews
  lockedPages?: Page[]; // Additional pages shown as locked thumbnails (for guest preview)
  totalPages?: number; // Total number of pages (including locked)
  onLockedPageClick?: (pageNumber: number) => void; // Callback when guest clicks locked page
  initialPage?: number; // Initial page index to display (for returning from sign-in)
  onPageChange?: (pageIndex: number, pageNumber: number) => void; // Callback when page changes
}

export default function BookViewer({
  pages,
  title,
  onClose,
  isGenerating = false,
  generatingProgress = 0,
  onMinimize,
  generationStartTime,
  textOverlays = [],
  bookId,
  showActions = false,
  bookCategory = "book",
  pageStatuses = [],
  onRetryPage,
  regeneratingPages = new Set(),
  onRegenerateAll,
  isRegenerating = false,
  purchased = true, // Default to true for backwards compatibility
  lockedPages = [],
  totalPages,
  onLockedPageClick,
  initialPage = 0,
  onPageChange,
}: BookViewerProps) {
  // Get image URL - use preview API for unpurchased books (watermarked, low-res)
  const getImageUrl = useCallback((pageNum: number, originalUrl: string) => {
    // If purchased or no bookId, use original URL
    if (purchased || !bookId) return originalUrl;
    // Route through preview API for watermarked version
    return `/api/preview-image/${bookId}/${pageNum}`;
  }, [purchased, bookId]);
  const [currentPage, setCurrentPage] = useState(() => Math.max(0, Math.min(initialPage, pages.length - 1)));
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Notify parent of page changes
  useEffect(() => {
    if (onPageChange && pages[currentPage]) {
      onPageChange(currentPage, pages[currentPage].page_number);
    }
  }, [currentPage, onPageChange, pages]);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [showTitles, setShowTitles] = useState(false); // Titles hidden by default
  const [shareTooltip, setShareTooltip] = useState<string | null>(null);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [showBugReport, setShowBugReport] = useState(false);
  const [bugReportContext, setBugReportContext] = useState<{
    bookId?: string;
    bookTitle?: string;
    pageNumber?: number;
    errorMessage?: string;
    errorType?: "generation_failed" | "page_stuck" | "other";
  }>({});

  // Calculate failed pages for error banner
  const failedPages = pageStatuses.filter(p => p.status === "failed");
  const hasFailedPages = failedPages.length > 0;

  // Get user-friendly error message
  const getErrorSummary = () => {
    if (failedPages.length === 0) return null;
    const firstError = failedPages[0]?.error;
    if (firstError?.includes("credits")) {
      return "Some pages couldn't be generated due to a temporary service issue. We're working on it!";
    }
    if (firstError?.includes("timeout")) {
      return "Some pages took too long to generate. Please try again.";
    }
    return "Some pages couldn't be generated. You can retry them or report the issue.";
  };

  // Open bug report with context
  const openBugReport = (pageNum?: number, error?: string) => {
    const pageStatus = pageNum !== undefined ? pageStatuses.find(p => p.pageNumber === pageNum) : failedPages[0];
    setBugReportContext({
      bookId,
      bookTitle: title,
      pageNumber: pageNum ?? pageStatus?.pageNumber,
      errorMessage: error ?? pageStatus?.error,
      errorType: "generation_failed",
    });
    setShowBugReport(true);
  };

  // Track elapsed time during generation
  useEffect(() => {
    if (!isGenerating || !generationStartTime) {
      setElapsedSeconds(0);
      return;
    }

    const interval = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - generationStartTime) / 1000));
    }, 1000);

    return () => clearInterval(interval);
  }, [isGenerating, generationStartTime]);

  const goToPage = useCallback((index: number) => {
    if (index >= 0 && index < pages.length) {
      setCurrentPage(index);
    }
  }, [pages.length]);

  const nextPage = useCallback(() => {
    goToPage(currentPage + 1);
  }, [currentPage, goToPage]);

  const prevPage = useCallback(() => {
    goToPage(currentPage - 1);
  }, [currentPage, goToPage]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") {
        nextPage();
      } else if (e.key === "ArrowLeft") {
        prevPage();
      } else if (e.key === "Escape") {
        if (isFullscreen) {
          setIsFullscreen(false);
        } else if (onClose) {
          onClose();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [nextPage, prevPage, isFullscreen, onClose]);

  if (isGenerating) {
    const expectedSeconds = 45; // Expected time ~45 seconds
    const remainingSeconds = Math.max(0, expectedSeconds - elapsedSeconds);
    const progressPercent = Math.min(95, (elapsedSeconds / expectedSeconds) * 100);

    return (
      <div className="bg-brand-purple-light border border-brand-purple-muted rounded-3xl p-8">
        <div className="max-w-md mx-auto">
          {/* Animated cover page icon */}
          <div className="relative w-32 h-32 mx-auto mb-6">
            {/* Book cover illustration */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="relative">
                {/* Book shape */}
                <div className="w-20 h-24 bg-gradient-to-br from-accent-gold to-amber-600 rounded-r-lg shadow-lg transform -rotate-3">
                  <div className="absolute inset-1 bg-cream/20 rounded-r-lg" />
                  <div className="absolute top-3 left-3 right-3 space-y-1.5">
                    <div className="h-1.5 bg-white/40 rounded animate-pulse" />
                    <div className="h-1.5 bg-white/30 rounded w-3/4 animate-pulse" style={{ animationDelay: "0.2s" }} />
                  </div>
                  {/* Sparkles */}
                  <div className="absolute -top-2 -right-2 text-xl animate-bounce">✨</div>
                  <div className="absolute -bottom-1 -left-1 text-lg animate-bounce" style={{ animationDelay: "0.5s" }}>✨</div>
                </div>
              </div>
            </div>
            {/* Rotating ring */}
            <svg className="absolute inset-0 w-full h-full animate-spin" style={{ animationDuration: "3s" }}>
              <circle
                cx="64"
                cy="64"
                r="58"
                fill="none"
                stroke="url(#gradient)"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray="100 260"
              />
              <defs>
                <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#F4C95D" />
                  <stop offset="100%" stopColor="#2DD4BF" />
                </linearGradient>
              </defs>
            </svg>
          </div>

          <h2 className="text-2xl font-black text-white mb-2 text-center">
            Creating your book
          </h2>
          <p className="text-text-muted mb-6 text-center">
            Our AI artists are crafting your personalized illustrations...
          </p>

          {/* Progress section */}
          <div className="bg-brand-dark/50 rounded-2xl p-4 mb-4">
            {/* Segmented progress bar */}
            <div className="flex gap-1 mb-3">
              {[...Array(10)].map((_, i) => (
                <div
                  key={i}
                  className={`flex-1 h-2 rounded-full transition-all duration-300 ${
                    i < Math.floor(progressPercent / 10)
                      ? "bg-gradient-to-r from-accent-gold to-accent-teal"
                      : i === Math.floor(progressPercent / 10)
                      ? "bg-accent-gold/50 animate-pulse"
                      : "bg-brand-purple-muted"
                  }`}
                />
              ))}
            </div>

            {/* Time info */}
            <div className="flex justify-between text-sm">
              <span className="text-text-muted">
                {elapsedSeconds}s elapsed
              </span>
              <span className="text-accent-gold font-bold">
                {remainingSeconds > 0 ? `~${remainingSeconds}s remaining` : "Almost done..."}
              </span>
            </div>
          </div>

          {/* Minimize button */}
          {onMinimize && (
            <button
              onClick={onMinimize}
              className="w-full py-3 px-4 rounded-xl bg-brand-purple hover:bg-brand-purple-muted border border-brand-purple-muted transition-colors flex items-center justify-center gap-3 group"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="text-accent-gold"
              >
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              <span className="text-white font-bold">Notify me when ready</span>
              <span className="text-text-muted text-sm group-hover:text-white transition-colors">
                Continue browsing
              </span>
            </button>
          )}

          <p className="text-center text-text-muted text-xs mt-4">
            You&apos;ll receive a notification when your cover is ready
          </p>
        </div>
      </div>
    );
  }

  if (pages.length === 0) {
    return (
      <div className="bg-brand-purple-light border border-brand-purple-muted rounded-3xl p-8 text-center relative">
        {/* Close button */}
        {onClose && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-lg hover:bg-brand-purple-muted transition-colors text-text-muted hover:text-white"
            title="Close"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        )}
        <div className="text-6xl mb-4">📚</div>
        <h2 className="text-2xl font-black text-white mb-2">No pages yet</h2>
        <p className="text-text-muted">Generate your book preview to see the pages here.</p>
      </div>
    );
  }

  const page = pages[currentPage];

  // Get text overlay for current page (from saved overlays or use story_text with defaults)
  const getPageOverlay = (pageNum: number, storyText?: string, pageTitle?: string): TextOverlay | null => {
    // First check for saved overlay
    const savedOverlay = textOverlays.find((o) => o.pageNumber === pageNum);
    if (savedOverlay) {
      // If saved overlay has text, use it; otherwise fall back to story text
      if (savedOverlay.text) {
        return savedOverlay;
      }
      // Use saved styling but with story text content
      if (storyText) {
        return { ...savedOverlay, text: storyText };
      }
      return savedOverlay;
    }

    // For cover page (page 0), show the book title
    if (pageNum === 0) {
      return {
        pageNumber: 0,
        text: title, // Use the book title
        position: { x: 50, y: 50 }, // Center of cover
        fontSize: 28,
        fontColor: "#FFFFFF",
        backgroundColor: "rgba(0,0,0,0.6)",
        textAlign: "center",
        visible: true,
      };
    }

    // If no saved overlay but we have story text, create a default one
    if (storyText) {
      return {
        pageNumber: pageNum,
        text: storyText,
        ...DEFAULT_OVERLAY_STYLE,
      };
    }

    return null;
  };

  const currentOverlay = getPageOverlay(page.page_number, page.story_text, page.title);

  return (
    <div className={`${isFullscreen ? "fixed inset-0 z-50 bg-brand-dark p-4" : ""}`}>
      <div className={`bg-brand-purple-light border border-brand-purple-muted rounded-3xl overflow-hidden ${isFullscreen ? "h-full flex flex-col" : ""}`}>
        {/* Header */}
        <div className="flex items-center justify-between p-3 sm:p-4 border-b border-brand-purple-muted">
          <div className="min-w-0 flex-1">
            <h3 className="text-base sm:text-lg font-bold text-white truncate">{title}</h3>
            <p className="text-xs sm:text-sm text-text-muted">{pages.length} pages</p>
            {bookId && (
              <p className="text-xs text-accent-gold font-mono mt-1 break-all">
                Book ID: {bookId}
              </p>
            )}
          </div>
          <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
            {/* Action buttons - icons on mobile, text on desktop */}
            {showActions && bookId && (
              <>
                {/* Edit button - use /editor for completed books, /edit for covers */}
                <Link
                  href={bookCategory === "book" ? `/book/${bookId}/editor` : `/book/${bookId}/edit?page=0`}
                  className="p-2 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-full border border-brand-purple-muted text-white hover:border-accent-gold hover:text-accent-gold transition-colors flex items-center gap-1.5"
                  title={bookCategory === "cover" ? "Edit Cover" : "Edit Book"}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                  </svg>
                  <span className="hidden sm:inline text-sm font-bold">Edit</span>
                </Link>

                {/* Primary action button */}
                {bookCategory === "cover" && (
                  <Link
                    href={`/create?book=${bookId}`}
                    className="p-2 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-full bg-accent-gold text-brand-dark hover:bg-accent-gold-light transition-colors flex items-center gap-1.5"
                    title="Generate Book"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 5v14M5 12h14" />
                    </svg>
                    <span className="hidden sm:inline text-sm font-bold">Generate</span>
                  </Link>
                )}
                {bookCategory === "book" && (
                  <Link
                    href={`/book/${bookId}/print`}
                    className="p-2 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-full bg-accent-gold text-brand-dark hover:bg-accent-gold-light transition-colors flex items-center gap-1.5"
                    title="Print Book"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                      <rect x="6" y="14" width="12" height="8" />
                    </svg>
                    <span className="hidden sm:inline text-sm font-bold">Print</span>
                  </Link>
                )}
                {(bookCategory === "generating" || bookCategory === "incomplete") && onRegenerateAll && (
                  <button
                    onClick={onRegenerateAll}
                    disabled={isRegenerating}
                    className={`p-2 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-full transition-colors flex items-center gap-1.5 disabled:opacity-50 ${
                      bookCategory === "incomplete"
                        ? "bg-red-500 text-white hover:bg-red-400"
                        : "bg-amber-500 text-brand-dark hover:bg-amber-400"
                    }`}
                    title={bookCategory === "incomplete" ? "Recover Pages" : "Regenerate All"}
                  >
                    {isRegenerating ? (
                      <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M23 4v6h-6M1 20v-6h6" />
                        <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                      </svg>
                    )}
                    <span className="hidden sm:inline text-sm font-bold">
                      {isRegenerating ? "..." : bookCategory === "incomplete" ? "Recover" : "Retry"}
                    </span>
                  </button>
                )}

                {/* Divider */}
                <div className="w-px h-6 bg-brand-purple-muted mx-1" />
              </>
            )}

            {/* Share button */}
            {bookId && (
              <div className="relative">
                <button
                  onClick={async () => {
                    const shareUrl = `https://fableandme.com/share/${bookId}`;
                    const shareData = {
                      title: `Check out "${title}" on Fable & Me`,
                      text: `I made this personalized storybook! Take a look:`,
                      url: shareUrl,
                    };

                    // Try native share API first (mobile)
                    if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
                      try {
                        await navigator.share(shareData);
                        return;
                      } catch (err) {
                        // User cancelled or error - fall through to menu
                        if ((err as Error).name === "AbortError") return;
                      }
                    }

                    // Desktop/fallback - show share menu
                    setShowShareMenu(!showShareMenu);
                  }}
                  className="p-2 rounded-lg hover:bg-brand-purple-muted transition-colors text-text-muted hover:text-white"
                  title="Share book"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="18" cy="5" r="3" />
                    <circle cx="6" cy="12" r="3" />
                    <circle cx="18" cy="19" r="3" />
                    <path d="M8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98" />
                  </svg>
                </button>

                {/* Share menu dropdown */}
                {showShareMenu && (
                  <>
                    {/* Backdrop to close menu */}
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setShowShareMenu(false)}
                    />
                    <div className="absolute top-full right-0 mt-2 w-56 bg-brand-dark border border-brand-purple-muted rounded-xl shadow-xl z-20 overflow-hidden">
                      <div className="p-2 border-b border-brand-purple-muted">
                        <p className="text-xs text-text-muted px-2">Share this book</p>
                      </div>
                      <div className="p-1">
                        {/* WhatsApp */}
                        <a
                          href={`https://wa.me/?text=${encodeURIComponent(`Check out "${title}" - a personalized storybook I made! https://fableandme.com/share/${bookId}`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-brand-purple-muted transition-colors"
                          onClick={() => setShowShareMenu(false)}
                        >
                          <div className="w-8 h-8 rounded-full bg-[#25D366] flex items-center justify-center">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
                              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                            </svg>
                          </div>
                          <span className="text-white font-medium">WhatsApp</span>
                        </a>

                        {/* Facebook Messenger */}
                        <a
                          href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(`https://fableandme.com/share/${bookId}`)}&quote=${encodeURIComponent(`Check out "${title}" - a personalized storybook I made!`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-brand-purple-muted transition-colors"
                          onClick={() => setShowShareMenu(false)}
                        >
                          <div className="w-8 h-8 rounded-full bg-[#0084FF] flex items-center justify-center">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
                              <path d="M12 2C6.477 2 2 6.145 2 11.243c0 2.908 1.438 5.503 3.688 7.199V22l3.405-1.869c.91.252 1.87.388 2.907.388 5.523 0 10-4.145 10-9.243S17.523 2 12 2zm.996 12.439l-2.545-2.717-4.97 2.717 5.465-5.805 2.608 2.717 4.908-2.717-5.466 5.805z"/>
                            </svg>
                          </div>
                          <span className="text-white font-medium">Facebook</span>
                        </a>

                        {/* Twitter/X */}
                        <a
                          href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(`Check out "${title}" - a personalized storybook I made on @fableandme!`)}&url=${encodeURIComponent(`https://fableandme.com/share/${bookId}`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-brand-purple-muted transition-colors"
                          onClick={() => setShowShareMenu(false)}
                        >
                          <div className="w-8 h-8 rounded-full bg-black flex items-center justify-center">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="white">
                              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                            </svg>
                          </div>
                          <span className="text-white font-medium">X (Twitter)</span>
                        </a>

                        {/* Email */}
                        <a
                          href={`mailto:?subject=${encodeURIComponent(`Check out "${title}" on Fable & Me`)}&body=${encodeURIComponent(`I made this personalized storybook and wanted to share it with you!\n\nhttps://fableandme.com/share/${bookId}`)}`}
                          className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-brand-purple-muted transition-colors"
                          onClick={() => setShowShareMenu(false)}
                        >
                          <div className="w-8 h-8 rounded-full bg-gray-600 flex items-center justify-center">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                              <polyline points="22,6 12,13 2,6"/>
                            </svg>
                          </div>
                          <span className="text-white font-medium">Email</span>
                        </a>

                        {/* Divider */}
                        <div className="my-1 border-t border-brand-purple-muted" />

                        {/* Copy Link */}
                        <button
                          onClick={async () => {
                            const shareUrl = `https://fableandme.com/share/${bookId}`;
                            try {
                              await navigator.clipboard.writeText(shareUrl);
                              setShareTooltip("Link copied!");
                              setTimeout(() => setShareTooltip(null), 2000);
                            } catch {
                              setShareTooltip("Copy failed");
                              setTimeout(() => setShareTooltip(null), 2000);
                            }
                            setShowShareMenu(false);
                          }}
                          className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-brand-purple-muted transition-colors w-full"
                        >
                          <div className="w-8 h-8 rounded-full bg-accent-gold/20 flex items-center justify-center">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#F4C95D" strokeWidth="2">
                              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
                              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
                            </svg>
                          </div>
                          <span className="text-white font-medium">Copy Link</span>
                        </button>

                        {/* Debug: Show full book ID and share URL */}
                        <div className="mt-2 px-3 py-2 bg-brand-dark/50 rounded-lg space-y-1">
                          <p className="text-xs text-accent-gold font-mono break-all">
                            {bookId}
                          </p>
                          <p className="text-[10px] text-text-muted break-all">
                            fableandme.com/share/{bookId}
                          </p>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {shareTooltip && (
                  <div className="absolute top-full right-0 mt-1 px-3 py-1.5 bg-brand-dark border border-brand-purple-muted rounded-lg text-sm text-white whitespace-nowrap z-10">
                    {shareTooltip}
                  </div>
                )}
              </div>
            )}

            {/* Toggle titles button */}
            <button
              onClick={() => setShowTitles(!showTitles)}
              className={`p-2 rounded-lg transition-colors ${
                showTitles
                  ? "bg-accent-gold/20 text-accent-gold"
                  : "hover:bg-brand-purple-muted text-text-muted hover:text-white"
              }`}
              title={showTitles ? "Hide page titles" : "Show page titles"}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 7V4h16v3M9 20h6M12 4v16" />
              </svg>
            </button>

            {/* Fullscreen button */}
            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="p-2 rounded-lg hover:bg-brand-purple-muted transition-colors text-text-muted hover:text-white"
              title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
            >
              {isFullscreen ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3" />
                </svg>
              )}
            </button>

            {/* Keyboard shortcuts hint - hidden on mobile */}
            <div className="hidden md:flex items-center gap-1 ml-2 text-xs text-text-muted">
              <kbd className="px-1.5 py-0.5 bg-brand-purple-muted rounded text-[10px]">←</kbd>
              <kbd className="px-1.5 py-0.5 bg-brand-purple-muted rounded text-[10px]">→</kbd>
              <span className="ml-1">navigate</span>
            </div>

            {/* Close button */}
            {onClose && (
              <button
                onClick={onClose}
                className="p-2 rounded-lg hover:bg-brand-purple-muted transition-colors text-text-muted hover:text-white"
                title="Close"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* Error banner for failed pages */}
        {hasFailedPages && (
          <div className="bg-red-500/10 border-b border-red-500/30 px-4 py-3">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 mt-0.5">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#EF4444" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 8v4M12 16h.01" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-white font-medium">
                  {failedPages.length === 1
                    ? `Page ${failedPages[0].pageNumber === 0 ? "Cover" : failedPages[0].pageNumber} failed to generate`
                    : `${failedPages.length} pages failed to generate`}
                </p>
                <p className="text-xs text-red-200/70 mt-0.5">
                  {getErrorSummary()}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {onRetryPage && failedPages.length === 1 && (
                  <button
                    onClick={() => onRetryPage(failedPages[0].pageId, failedPages[0].pageNumber)}
                    className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M23 4v6h-6M1 20v-6h6" />
                      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                    </svg>
                    Retry
                  </button>
                )}
                {onRegenerateAll && failedPages.length > 1 && (
                  <button
                    onClick={onRegenerateAll}
                    disabled={isRegenerating}
                    className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {isRegenerating ? (
                      <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M23 4v6h-6M1 20v-6h6" />
                        <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                      </svg>
                    )}
                    Retry All
                  </button>
                )}
                <button
                  onClick={() => openBugReport()}
                  className="px-3 py-1.5 border border-white/30 hover:border-white/50 text-white text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                    <polyline points="22,6 12,13 2,6"/>
                  </svg>
                  Report
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main content */}
        <div className={`relative ${isFullscreen ? "flex-1 flex flex-col" : ""}`}>
          {/* Page image */}
          <div className={`relative ${isFullscreen ? "flex-1" : "aspect-[3/2]"} bg-black flex items-center justify-center`}>
            <img
              src={getImageUrl(page.page_number, page.url)}
              alt={page.title}
              className="max-w-full max-h-full object-contain"
            />

            {/* Page indicator - center bottom of image */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/70 px-4 py-2 rounded-full text-white text-sm font-bold">
              {page.page_number === 0 ? "Cover" : `Page ${page.page_number}`} of {(totalPages ?? pages.length) - 1}
            </div>

            {/* Navigation arrows */}
            {currentPage > 0 && (
              <button
                onClick={prevPage}
                className="absolute left-4 top-1/2 -translate-y-1/2 w-14 h-14 rounded-full bg-black/60 hover:bg-black/80 flex items-center justify-center text-white transition-colors"
              >
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M15 18l-6-6 6-6" />
                </svg>
              </button>
            )}
            {currentPage < pages.length - 1 && (
              <button
                onClick={nextPage}
                className="absolute right-4 top-1/2 -translate-y-1/2 w-14 h-14 rounded-full bg-black/60 hover:bg-black/80 flex items-center justify-center text-white transition-colors"
              >
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 18l6-6-6-6" />
                </svg>
              </button>
            )}
          </div>

          {/* Story text panel - below image (not on cover) */}
          {page.page_number !== 0 && page.story_text && (
            <div className="bg-white p-6 border-t-4 border-accent-gold">
              {showTitles && page.title && (
                <h3 className="text-xl font-black text-brand-dark mb-3">{page.title}</h3>
              )}
              <p className="text-brand-dark text-lg leading-relaxed">
                {page.story_text}
              </p>
            </div>
          )}
        </div>

        {/* AI Disclaimer */}
        <div className="px-4 pt-3 text-center">
          <p className="text-[10px] text-text-muted/70">
            AI-generated illustrations are artistic interpretations. Likeness may vary.{" "}
            <a href="/guidelines" target="_blank" className="text-accent-gold/70 hover:text-accent-gold">
              Learn more
            </a>
          </p>
        </div>

        {/* Thumbnails with status indicators */}
        <div className="p-4 border-t border-brand-purple-muted">
          <div className="flex justify-center gap-2 flex-wrap">
            {/* Build combined list: all pageStatuses, using page images where available */}
            {(() => {
              // Get all page numbers from pageStatuses
              const allPageNumbers = pageStatuses.map(s => s.pageNumber).sort((a, b) => a - b);

              // If no pageStatuses, fall back to pages array
              const pageNumbersToShow = allPageNumbers.length > 0
                ? allPageNumbers
                : pages.map(p => p.page_number);

              return pageNumbersToShow.map((pageNum) => {
                const pageData = pages.find(p => p.page_number === pageNum);
                const status = pageStatuses.find((s) => s.pageNumber === pageNum);
                const isRegenerating = status && regeneratingPages.has(status.pageId);
                const pageStatus = status?.status || (pageData ? "completed" : "pending");
                const canRetry = (pageStatus === "failed" || pageStatus === "pending" || pageStatus === "generating") && !isRegenerating;
                const pageIndex = pages.findIndex(p => p.page_number === pageNum);
                const isCurrentPage = pageIndex === currentPage && pageIndex !== -1;

                // Border color based on status
                const getBorderClass = () => {
                  if (isCurrentPage) return "ring-2 ring-accent-gold scale-105";
                  switch (pageStatus) {
                    case "completed": return "ring-2 ring-green-500";
                    case "generating": return "ring-2 ring-amber-500";
                    case "failed": return "ring-2 ring-red-500";
                    case "pending": return "ring-2 ring-gray-500";
                    default: return "";
                  }
                };

                return (
                  <div key={pageNum} className="relative group">
                    <button
                      onClick={() => pageIndex !== -1 && goToPage(pageIndex)}
                      disabled={pageIndex === -1}
                      className={`relative rounded-lg overflow-hidden transition-all ${getBorderClass()} ${
                        !isCurrentPage ? "opacity-80 hover:opacity-100" : ""
                      } ${pageIndex === -1 ? "cursor-not-allowed" : ""}`}
                    >
                      {/* Show image if available, otherwise placeholder */}
                      {pageData ? (
                        <img
                          src={getImageUrl(pageNum, pageData.url)}
                          alt={pageData.title}
                          className="w-16 h-10 object-cover"
                        />
                      ) : (
                        <div className="w-16 h-10 bg-brand-purple flex items-center justify-center">
                          {pageStatus === "generating" || isRegenerating ? (
                            <div className="w-5 h-5 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                          ) : pageStatus === "failed" ? (
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#EF4444" strokeWidth="3">
                              <path d="M18 6L6 18M6 6l12 12" />
                            </svg>
                          ) : (
                            <div className="w-3 h-3 rounded-full bg-gray-400" />
                          )}
                        </div>
                      )}

                      {/* Page number */}
                      <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-[10px] font-bold text-center py-0.5">
                        {pageNum === 0 ? "Cover" : `P${pageNum}`}
                      </div>

                      {/* Status overlay for pages with images but non-completed status */}
                      {pageData && pageStatus !== "completed" && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                          {(pageStatus === "generating" || isRegenerating) && (
                            <div className="w-5 h-5 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                          )}
                          {pageStatus === "failed" && !isRegenerating && (
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#EF4444" strokeWidth="3">
                              <path d="M18 6L6 18M6 6l12 12" />
                            </svg>
                          )}
                        </div>
                      )}
                    </button>

                    {/* Retry button overlay on hover for failed/pending/stuck pages */}
                    {canRetry && onRetryPage && status && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onRetryPage(status.pageId, pageNum);
                        }}
                        className="absolute inset-0 bg-black/70 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                        title={pageStatus === "generating" ? "Page stuck - click to retry" : "Retry generation"}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
                          <path d="M23 4v6h-6M1 20v-6h6" />
                          <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                        </svg>
                      </button>
                    )}
                  </div>
                );
              });
            })()}

            {/* Locked pages (for guest preview) */}
            {lockedPages.map((p) => (
              <div key={`locked-${p.page_number}`} className="relative group">
                <button
                  onClick={() => onLockedPageClick?.(p.page_number)}
                  className="relative rounded-lg overflow-hidden transition-all opacity-50 hover:opacity-70 grayscale"
                  title="Sign in to view this page"
                >
                  <img
                    src={getImageUrl(p.page_number, p.url)}
                    alt={p.title}
                    className="w-16 h-10 object-cover"
                  />

                  {/* Page number */}
                  <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-[10px] font-bold text-center py-0.5">
                    P{p.page_number}
                  </div>

                  {/* Lock overlay */}
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                  </div>
                </button>
              </div>
            ))}
          </div>

          {/* Page indicator and legend */}
          <div className="flex items-center justify-center gap-4 mt-3 text-xs text-text-muted">
            <span>Page {currentPage + 1} of {totalPages ?? pages.length}</span>
            {pageStatuses.length > 0 && (
              <>
                <span className="text-brand-purple-muted">|</span>
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-500" /> Done</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" /> Working</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" /> Failed</span>
                </div>
              </>
            )}
          </div>

          {/* Use ← → arrow keys */}
          <p className="text-center text-text-muted text-xs mt-2">
            Use ← → arrow keys to navigate
          </p>
        </div>

      </div>

      {/* Bug Report Modal */}
      <BugReportModal
        isOpen={showBugReport}
        onClose={() => setShowBugReport(false)}
        context={bugReportContext}
      />
    </div>
  );
}
