"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { showSuccess, showError } from "@/components/ui/Toast";
import type { PageStatus, PageVersion } from "@/lib/types";

interface EditorState {
  bookId: string;
  status: string;
  freeEditsRemaining: number;
  userTokens: number;
  title?: string;
  pageStatuses: PageStatus[];
  previewPages: { url: string; page_number: number; title?: string }[];
}

interface BookEditorContentProps {
  bookId: string;
}

export default function BookEditorContent({ bookId }: BookEditorContentProps) {
  const router = useRouter();
  const [state, setState] = useState<EditorState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Selected page (0 = cover)
  const [selectedPage, setSelectedPage] = useState(0);
  const [editInstructions, setEditInstructions] = useState("");
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [regeneratingPages, setRegeneratingPages] = useState<Set<string>>(new Set());

  // Polling ref
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);
  // Track previous generating pages to detect completion
  const prevRegeneratingRef = useRef<Set<string>>(new Set());
  // Track failed image loads
  const [failedImages, setFailedImages] = useState<Set<number>>(new Set());

  // Fetch editor state
  const fetchState = useCallback(async () => {
    try {
      const res = await fetch(`/api/books/${bookId}/editor-regenerate`);
      if (!res.ok) {
        if (res.status === 404) {
          setError("Book not found");
        } else if (res.status === 401) {
          router.push("/login");
          return;
        } else {
          const data = await res.json();
          setError(data.error || "Failed to load book");
        }
        return;
      }

      const data = await res.json();
      setState(data);

      // Check which pages are currently generating
      const generating = new Set<string>();
      const completed = new Set<string>();
      const failed = new Set<string>();

      (data.pageStatuses || []).forEach((ps: PageStatus) => {
        if (ps.status === "generating" || ps.status === "pending") {
          generating.add(ps.pageId);
        } else if (ps.status === "completed") {
          completed.add(ps.pageId);
        } else if (ps.status === "failed") {
          failed.add(ps.pageId);
        }
      });

      // Check for newly completed or failed pages
      prevRegeneratingRef.current.forEach((pageId) => {
        if (completed.has(pageId)) {
          const pageName = pageId === "cover" ? "Cover" : `Page ${pageId.replace("page-", "")}`;
          showSuccess(`${pageName} regenerated successfully!`);
        } else if (failed.has(pageId)) {
          const pageName = pageId === "cover" ? "Cover" : `Page ${pageId.replace("page-", "")}`;
          showError(`${pageName} failed to regenerate`);
        }
      });

      prevRegeneratingRef.current = generating;
      setRegeneratingPages(generating);

      setLoading(false);
    } catch (err) {
      console.error("Failed to fetch editor state:", err);
      setError("Failed to load editor");
      setLoading(false);
    }
  }, [bookId, router]);

  // Initial fetch
  useEffect(() => {
    fetchState();
  }, [fetchState]);

  // Poll when pages are regenerating
  useEffect(() => {
    if (regeneratingPages.size > 0) {
      // Start polling
      pollIntervalRef.current = setInterval(() => {
        fetchState();
      }, 3000);
    } else {
      // Stop polling
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    }

    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, [regeneratingPages.size, fetchState]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't navigate if typing in textarea
      if (e.target instanceof HTMLTextAreaElement) return;

      const totalPages = state?.previewPages.length || 0;
      if (totalPages === 0) return;

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setSelectedPage((prev) => Math.max(0, prev - 1));
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setSelectedPage((prev) => Math.min(totalPages - 1, prev + 1));
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [state?.previewPages.length]);

  // Handle regenerate
  const handleRegenerate = async () => {
    if (!state || isRegenerating) return;

    const pageId = selectedPage === 0 ? "cover" : `page-${selectedPage}`;

    setIsRegenerating(true);
    setRegeneratingPages((prev) => new Set(prev).add(pageId));

    try {
      const res = await fetch(`/api/books/${bookId}/editor-regenerate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pageId,
          editInstructions: editInstructions.trim() || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 402) {
          showError(`You need tokens to regenerate. You have ${data.tokensAvailable} tokens.`);
        } else {
          showError(data.error || "Failed to start regeneration");
        }
        setIsRegenerating(false);
        setRegeneratingPages((prev) => {
          const next = new Set(prev);
          next.delete(pageId);
          return next;
        });
        return;
      }

      // Update local state with new free edits count
      setState((prev) =>
        prev ? { ...prev, freeEditsRemaining: data.freeEditsRemaining } : prev
      );

      const pageName = selectedPage === 0 ? "Cover" : `Page ${selectedPage}`;
      showSuccess(`${pageName} regeneration started!`);

      // Store instructions before clearing
      const instructions = editInstructions.trim();

      // Clear edit instructions
      setEditInstructions("");

      // Track this page as regenerating for completion detection
      prevRegeneratingRef.current.add(pageId);

      // Now trigger the actual generation by calling retry-page then generate-page
      // The editor-regenerate endpoint sets status to pending, now we need to trigger generation
      await triggerGeneration(pageId, instructions);
    } catch (err) {
      console.error("Regeneration error:", err);
      showError("Failed to start regeneration");
      setIsRegenerating(false);
    }
  };

  // Trigger the actual image generation
  const triggerGeneration = async (pageId: string, instructions?: string) => {
    try {
      // For cover, use the generate endpoint
      if (pageId === "cover") {
        const res = await fetch(`/api/books/${bookId}/generate`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            regenerate: true,
            editInstructions: instructions || undefined,
          }),
        });

        if (!res.ok) {
          const data = await res.json();
          console.error("Cover generation failed:", data.error);
        }
      } else {
        // For interior pages, use generate-page with edit instructions
        const res = await fetch(`/api/books/${bookId}/generate-page`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            pageId,
            editInstructions: instructions || undefined,
          }),
        });

        if (!res.ok) {
          const data = await res.json();
          console.error("Page generation failed:", data.error);
        }
      }
    } catch (err) {
      console.error("Generation trigger error:", err);
    } finally {
      setIsRegenerating(false);
    }
  };

  // Revert to a previous version
  const handleRevert = async (pageId: string, versionIndex: number) => {
    try {
      const res = await fetch(`/api/books/${bookId}/switch-version`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pageId, versionIndex }),
      });

      if (!res.ok) {
        const data = await res.json();
        showError(data.error || "Failed to revert");
        return;
      }

      const pageName = pageId === "cover" ? "Cover" : `Page ${pageId.replace("page-", "")}`;
      showSuccess(`${pageName} reverted to previous version`);

      // Refresh state
      await fetchState();
    } catch (err) {
      console.error("Revert error:", err);
      showError("Failed to revert");
    }
  };

  // Get current page data
  const getCurrentPageData = () => {
    if (!state) return null;

    const pageStatus = state.pageStatuses.find(
      (ps) => ps.pageNumber === selectedPage
    );
    const previewPage = state.previewPages.find(
      (pp) => pp.page_number === selectedPage
    );

    return {
      pageStatus,
      previewPage,
      pageId: selectedPage === 0 ? "cover" : `page-${selectedPage}`,
      isGenerating: pageStatus?.status === "generating" || pageStatus?.status === "pending",
      url: previewPage?.url || pageStatus?.url,
      versions: pageStatus?.versions || [],
    };
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-dark flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-accent-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-text-muted">Loading editor...</p>
        </div>
      </div>
    );
  }

  if (error || !state) {
    return (
      <div className="min-h-screen bg-brand-dark flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 mb-4">{error || "Failed to load"}</p>
          <Link href="/books" className="text-accent-gold hover:underline">
            Back to My Books
          </Link>
        </div>
      </div>
    );
  }

  const currentPage = getCurrentPageData();
  const totalPages = state.previewPages.length;

  return (
    <div className="min-h-screen bg-brand-dark">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-brand-darker border-b border-brand-purple-muted">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/books"
              className="text-text-muted hover:text-white flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back
            </Link>
            <div className="h-6 w-px bg-brand-purple-muted" />
            <h1 className="text-lg font-semibold text-white truncate max-w-[200px] sm:max-w-none">
              {state.title || "Edit Book"}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            {/* Free edits badge */}
            <div className="text-sm">
              {state.freeEditsRemaining > 0 ? (
                <span className="text-green-400">
                  {state.freeEditsRemaining} free edit{state.freeEditsRemaining !== 1 ? "s" : ""} left
                </span>
              ) : (
                <span className="text-text-muted">
                  {state.userTokens} token{state.userTokens !== 1 ? "s" : ""}
                </span>
              )}
            </div>

            <Link
              href={`/book/${bookId}`}
              className="px-4 py-2 bg-accent-gold text-brand-dark font-semibold rounded-lg hover:bg-accent-gold-light transition-colors"
            >
              Done
            </Link>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main preview area */}
          <div className="lg:col-span-2 space-y-4">
            {/* Current page preview with navigation */}
            <div className="bg-brand-purple rounded-2xl p-4 border border-brand-purple-muted">
              <div className="relative">
                {/* Left arrow */}
                <button
                  onClick={() => setSelectedPage((prev) => Math.max(0, prev - 1))}
                  disabled={selectedPage === 0}
                  className={`absolute left-2 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                    selectedPage === 0
                      ? "bg-brand-dark/30 text-text-muted/30 cursor-not-allowed"
                      : "bg-brand-dark/80 text-white hover:bg-brand-dark"
                  }`}
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>

                {/* Right arrow */}
                <button
                  onClick={() => setSelectedPage((prev) => Math.min(totalPages - 1, prev + 1))}
                  disabled={selectedPage >= totalPages - 1}
                  className={`absolute right-2 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                    selectedPage >= totalPages - 1
                      ? "bg-brand-dark/30 text-text-muted/30 cursor-not-allowed"
                      : "bg-brand-dark/80 text-white hover:bg-brand-dark"
                  }`}
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>

                <div className="aspect-[4/3] bg-brand-dark rounded-xl overflow-hidden">
                  {currentPage?.isGenerating ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <div className="w-16 h-16 border-4 border-accent-gold border-t-transparent rounded-full animate-spin mb-4" />
                      <p className="text-text-muted">Generating new image...</p>
                      <p className="text-sm text-text-muted/60 mt-1">This takes about 45 seconds</p>
                    </div>
                  ) : currentPage?.url && !failedImages.has(selectedPage) ? (
                    <div className="relative w-full h-full">
                      <Image
                        src={`${currentPage.url}${currentPage.url.includes("?") ? "&" : "?"}t=${Date.now()}`}
                        alt={`Page ${selectedPage}`}
                        fill
                        className="object-contain"
                        unoptimized
                        onError={() => {
                          setFailedImages((prev) => new Set(prev).add(selectedPage));
                        }}
                      />
                    </div>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2">
                      <svg className="w-12 h-12 text-text-muted/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <p className="text-text-muted">
                        {failedImages.has(selectedPage) ? "Image failed to load" : "No image available"}
                      </p>
                      {failedImages.has(selectedPage) && (
                        <button
                          onClick={() => {
                            setFailedImages((prev) => {
                              const next = new Set(prev);
                              next.delete(selectedPage);
                              return next;
                            });
                          }}
                          className="text-sm text-accent-gold hover:underline"
                        >
                          Retry
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Page indicator with keyboard hint */}
              <div className="mt-3 text-center text-sm text-text-muted">
                {selectedPage === 0 ? "Cover" : `Page ${selectedPage}`} of {totalPages - 1}
                <span className="hidden sm:inline text-text-muted/50 ml-2">
                  (← → to navigate)
                </span>
              </div>
            </div>

            {/* Thumbnail strip */}
            <div className="bg-brand-purple rounded-2xl p-4 border border-brand-purple-muted">
              <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-brand-purple-muted">
                {state.previewPages
                  .sort((a, b) => a.page_number - b.page_number)
                  .map((page) => {
                    const pageStatus = state.pageStatuses.find(
                      (ps) => ps.pageNumber === page.page_number
                    );
                    const isSelected = selectedPage === page.page_number;
                    const isGenerating =
                      pageStatus?.status === "generating" ||
                      pageStatus?.status === "pending";

                    return (
                      <button
                        key={page.page_number}
                        onClick={() => setSelectedPage(page.page_number)}
                        className={`relative shrink-0 w-20 h-16 rounded-lg overflow-hidden border-2 transition-all ${
                          isSelected
                            ? "border-accent-gold ring-2 ring-accent-gold/30"
                            : "border-transparent hover:border-brand-purple-muted"
                        }`}
                      >
                        {page.url ? (
                          <Image
                            src={page.url}
                            alt={`Page ${page.page_number}`}
                            fill
                            className="object-cover"
                            unoptimized
                          />
                        ) : (
                          <div className="w-full h-full bg-brand-dark flex items-center justify-center">
                            <span className="text-xs text-text-muted">
                              {page.page_number === 0 ? "Cover" : page.page_number}
                            </span>
                          </div>
                        )}

                        {/* Generating overlay */}
                        {isGenerating && (
                          <div className="absolute inset-0 bg-brand-dark/80 flex items-center justify-center">
                            <div className="w-5 h-5 border-2 border-accent-gold border-t-transparent rounded-full animate-spin" />
                          </div>
                        )}

                        {/* Page number badge */}
                        <div className="absolute bottom-0.5 right-0.5 bg-brand-dark/80 text-xs text-white px-1 rounded">
                          {page.page_number === 0 ? "C" : page.page_number}
                        </div>
                      </button>
                    );
                  })}
              </div>
            </div>
          </div>

          {/* Editor panel */}
          <div className="space-y-4">
            {/* Edit instructions */}
            <div className="bg-brand-purple rounded-2xl p-4 border border-brand-purple-muted">
              <h2 className="font-semibold text-white mb-3">Edit this page</h2>

              <textarea
                value={editInstructions}
                onChange={(e) => setEditInstructions(e.target.value)}
                placeholder="Describe what you want to change...&#10;&#10;Example: Make the background brighter, add more stars in the sky"
                className="w-full h-32 bg-brand-dark border border-brand-purple-muted rounded-lg px-3 py-2 text-white placeholder-text-muted/50 resize-none focus:outline-none focus:border-accent-gold"
                disabled={currentPage?.isGenerating || isRegenerating}
              />

              <button
                onClick={handleRegenerate}
                disabled={currentPage?.isGenerating || isRegenerating}
                className={`w-full mt-3 py-3 rounded-xl font-semibold transition-all ${
                  currentPage?.isGenerating || isRegenerating
                    ? "bg-brand-dark text-text-muted cursor-not-allowed"
                    : "bg-accent-gold text-brand-dark hover:bg-accent-gold-light"
                }`}
              >
                {currentPage?.isGenerating || isRegenerating ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-brand-dark border-t-transparent rounded-full animate-spin" />
                    Regenerating...
                  </span>
                ) : state.freeEditsRemaining > 0 ? (
                  "Regenerate (Free)"
                ) : (
                  "Regenerate (1 token)"
                )}
              </button>

              <p className="text-xs text-text-muted mt-2 text-center">
                {state.freeEditsRemaining > 0
                  ? `${state.freeEditsRemaining} free edit${state.freeEditsRemaining !== 1 ? "s" : ""} remaining`
                  : `You have ${state.userTokens} tokens`}
              </p>
            </div>

            {/* Version history */}
            {currentPage?.versions && currentPage.versions.length > 0 && (
              <div className="bg-brand-purple rounded-2xl p-4 border border-brand-purple-muted">
                <h2 className="font-semibold text-white mb-3">
                  Previous versions ({currentPage.versions.length})
                </h2>

                <div className="grid grid-cols-3 gap-2">
                  {currentPage.versions.map((version, index) => (
                    <button
                      key={index}
                      onClick={() => handleRevert(currentPage.pageId, index)}
                      className="relative aspect-[4/3] rounded-lg overflow-hidden border border-brand-purple-muted hover:border-accent-gold group transition-colors"
                    >
                      <Image
                        src={version.url}
                        alt={`Version ${index + 1}`}
                        fill
                        className="object-cover"
                        unoptimized
                      />
                      <div className="absolute inset-0 bg-brand-dark/0 group-hover:bg-brand-dark/60 transition-colors flex items-center justify-center">
                        <span className="text-white text-xs font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
                          Use this
                        </span>
                      </div>
                    </button>
                  ))}
                </div>

                <p className="text-xs text-text-muted mt-2">
                  Click a version to restore it
                </p>
              </div>
            )}

            {/* Tips */}
            <div className="bg-brand-purple/50 rounded-2xl p-4 border border-brand-purple-muted/50">
              <h3 className="font-medium text-white mb-2">Tips</h3>
              <ul className="text-sm text-text-muted space-y-1">
                <li>• Be specific about what to change</li>
                <li>• You can browse other pages while waiting</li>
                <li>• Previous versions are saved automatically</li>
                <li>• Click a previous version to restore it</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
