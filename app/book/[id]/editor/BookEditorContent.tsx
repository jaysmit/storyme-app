"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { showSuccess, showError } from "@/components/ui/Toast";
import type { PageStatus, PageVersion } from "@/lib/types";

interface PersonalizedPage {
  page_number: number;
  story_text: string;
}

interface ReferenceImage {
  id: string;
  url: string;
  name: string;
  displayName?: string;
}

interface CharacterSnapshot {
  id: string;
  name: string;
  generated_image_url?: string;
}

interface EditorState {
  bookId: string;
  status: string;
  freeEditsRemaining: number;
  userTokens: number;
  title?: string;
  pageStatuses: PageStatus[];
  previewPages: { url: string; page_number: number; title?: string }[];
  isCustomStory?: boolean;
  personalizedPages?: PersonalizedPage[];
  referenceImages?: ReferenceImage[]; // All ref images for the book
  pageReferenceImages?: Record<string, string[]>; // pageId -> array of ref IDs used originally
  charactersSnapshot?: CharacterSnapshot[]; // Crew characters with caricatures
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

  // Tab state: "image" or "text"
  const [activeTab, setActiveTab] = useState<"image" | "text">("image");

  // Edit mode: "tweak" (keep similar) or "new" (create entirely new)
  const [editMode, setEditMode] = useState<"tweak" | "new">("tweak");

  // Text editing state
  const [editedText, setEditedText] = useState<Record<number, string>>({});
  const [isSavingText, setIsSavingText] = useState(false);

  // Reference images for edit - stores new refs attached for this edit session
  const [attachedRefImages, setAttachedRefImages] = useState<ReferenceImage[]>([]);
  const refImageInputRef = useRef<HTMLInputElement>(null);
  const [editingRefId, setEditingRefId] = useState<string | null>(null);
  const [editingRefName, setEditingRefName] = useState("");
  const [showAllRefs, setShowAllRefs] = useState(false);

  // Polling ref
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);
  // Track previous generating pages to detect completion
  const prevRegeneratingRef = useRef<Set<string>>(new Set());
  // Track failed image loads
  const [failedImages, setFailedImages] = useState<Set<number>>(new Set());

  // Countdown timer for generation (45 seconds)
  const [countdownSeconds, setCountdownSeconds] = useState<number | null>(null);
  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Start countdown when regenerating begins
  useEffect(() => {
    if (isRegenerating && countdownSeconds === null) {
      // Start the countdown
      setCountdownSeconds(45);
    } else if (!isRegenerating && countdownSeconds !== null) {
      // Stop the countdown when generation finishes
      setCountdownSeconds(null);
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = null;
      }
    }
  }, [isRegenerating, countdownSeconds]);

  // Countdown tick effect
  useEffect(() => {
    if (countdownSeconds === null || countdownSeconds <= 0) {
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = null;
      }
      return;
    }

    countdownIntervalRef.current = setInterval(() => {
      setCountdownSeconds((prev) => {
        if (prev === null || prev <= 1) {
          return 0; // Stop at 0, don't go negative
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = null;
      }
    };
  }, [countdownSeconds]);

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

  // Handle regenerate with edit (keep image similar, apply changes)
  const handleEditImage = async () => {
    if (!state || isRegenerating || !editInstructions.trim()) {
      if (!editInstructions.trim()) {
        showError("Please describe the changes you want to make");
        return;
      }
      return;
    }

    const pageId = selectedPage === 0 ? "cover" : `page-${selectedPage}`;

    setIsRegenerating(true);
    setRegeneratingPages((prev) => new Set(prev).add(pageId));

    try {
      const res = await fetch(`/api/books/${bookId}/editor-regenerate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pageId,
          editInstructions: `IMPORTANT: Keep the current image as similar as possible. Only make these specific changes: ${editInstructions.trim()}`,
          isEdit: true, // Flag to indicate this is an edit, not a full regenerate
          newReferenceImages: attachedRefImages.length > 0 ? attachedRefImages : undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 402) {
          showError(`You need tokens to edit. You have ${data.tokensAvailable} tokens.`);
        } else {
          showError(data.error || "Failed to start edit");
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
      showSuccess(`${pageName} edit started!`);

      // Store instructions before clearing
      const instructions = `IMPORTANT: Keep the current image as similar as possible. Only make these specific changes: ${editInstructions.trim()}`;

      // Clear edit instructions and attached refs
      setEditInstructions("");
      setAttachedRefImages([]);

      // Track this page as regenerating for completion detection
      prevRegeneratingRef.current.add(pageId);

      // Trigger the actual generation
      await triggerGeneration(pageId, instructions);
    } catch (err) {
      console.error("Edit error:", err);
      showError("Failed to start edit");
      setIsRegenerating(false);
    }
  };

  // Handle full regenerate (create entirely new image)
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
          editInstructions: editInstructions.trim() ? `Create a completely new image with these preferences: ${editInstructions.trim()}` : undefined,
          isEdit: false,
          newReferenceImages: attachedRefImages.length > 0 ? attachedRefImages : undefined,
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

      const instructions = editInstructions.trim() ? `Create a completely new image with these preferences: ${editInstructions.trim()}` : undefined;

      // Clear edit instructions and attached refs
      setEditInstructions("");
      setAttachedRefImages([]);

      // Track this page as regenerating for completion detection
      prevRegeneratingRef.current.add(pageId);

      // Trigger the actual generation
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
      // Check if this is a custom story
      const isCustom = state?.isCustomStory;

      if (isCustom) {
        // Custom stories use the custom-story endpoint for all pages
        const pageNumber = pageId === "cover" ? 0 : parseInt(pageId.replace("page-", ""), 10);
        const res = await fetch(`/api/custom-story/generate-page`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bookId,
            pageId,
            pageNumber,
            editInstructions: instructions || undefined,
          }),
        });

        if (!res.ok) {
          const data = await res.json();
          console.error("Custom page generation failed:", data.error);
        }
      } else {
        // Template books use the standard endpoints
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
      }
    } catch (err) {
      console.error("Generation trigger error:", err);
    } finally {
      setIsRegenerating(false);
    }
  };

  // Force retry a stuck page
  const handleForceRetry = async () => {
    if (!state) return;

    const pageId = selectedPage === 0 ? "cover" : `page-${selectedPage}`;
    setIsRegenerating(true);

    try {
      // Use retry-page endpoint to reset the page status
      const res = await fetch(`/api/books/${bookId}/retry-page`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pageId }),
      });

      if (!res.ok) {
        const data = await res.json();
        showError(data.error || "Failed to retry page");
        setIsRegenerating(false);
        return;
      }

      const pageName = selectedPage === 0 ? "Cover" : `Page ${selectedPage}`;
      showSuccess(`${pageName} retry started!`);

      // Track this page as regenerating for completion detection
      prevRegeneratingRef.current.add(pageId);
      setRegeneratingPages((prev) => new Set(prev).add(pageId));

      // Trigger the actual generation
      await triggerGeneration(pageId);

      // Refresh state
      await fetchState();
    } catch (err) {
      console.error("Force retry error:", err);
      showError("Failed to retry page");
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

  // Save text edits
  const handleSaveText = async () => {
    if (!state || isSavingText) return;

    // Check if there are unsaved changes
    const currentText = getCurrentPageText();
    const editedTextForPage = editedText[selectedPage];

    if (editedTextForPage === undefined || editedTextForPage === currentText) {
      showError("No changes to save");
      return;
    }

    setIsSavingText(true);

    try {
      const res = await fetch(`/api/books/${bookId}/update-text`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pageNumber: selectedPage,
          text: editedTextForPage,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        showError(data.error || "Failed to save text");
        setIsSavingText(false);
        return;
      }

      showSuccess("Text saved!");

      // Update local state
      setState((prev) => {
        if (!prev) return prev;
        const newPersonalizedPages = [...(prev.personalizedPages || [])];
        const existingIndex = newPersonalizedPages.findIndex(p => p.page_number === selectedPage);
        if (existingIndex >= 0) {
          newPersonalizedPages[existingIndex] = { page_number: selectedPage, story_text: editedTextForPage };
        } else {
          newPersonalizedPages.push({ page_number: selectedPage, story_text: editedTextForPage });
        }
        return { ...prev, personalizedPages: newPersonalizedPages };
      });

      // Clear edited text for this page (now saved)
      setEditedText((prev) => {
        const next = { ...prev };
        delete next[selectedPage];
        return next;
      });
    } catch (err) {
      console.error("Save text error:", err);
      showError("Failed to save text");
    } finally {
      setIsSavingText(false);
    }
  };

  // Get current page text
  const getCurrentPageText = (): string => {
    if (!state) return "";
    const personalizedPage = state.personalizedPages?.find(p => p.page_number === selectedPage);
    return personalizedPage?.story_text || "";
  };

  // Check if text has unsaved changes
  const hasUnsavedTextChanges = (): boolean => {
    const currentText = getCurrentPageText();
    const edited = editedText[selectedPage];
    return edited !== undefined && edited !== currentText;
  };

  // Check if a page is stuck (generating for more than 4 minutes)
  // Normal generation takes 45-60 seconds, so 4 minutes is a safe threshold
  const isPageStuck = (pageStatus: PageStatus | undefined): boolean => {
    if (!pageStatus) return false;
    if (pageStatus.status !== "generating" && pageStatus.status !== "pending") return false;

    const startedAt = pageStatus.startedAt || pageStatus.claimedAt;
    // If no start time, the page just started - not stuck yet
    if (!startedAt) return false;

    const elapsed = Date.now() - new Date(startedAt).getTime();
    return elapsed > 4 * 60 * 1000; // 4 minutes (generous buffer for normal 45-60s generation)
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

    const isGenerating = pageStatus?.status === "generating" || pageStatus?.status === "pending";
    const isStuck = isPageStuck(pageStatus);

    return {
      pageStatus,
      previewPage,
      pageId: selectedPage === 0 ? "cover" : `page-${selectedPage}`,
      isGenerating,
      isStuck,
      url: previewPage?.url || pageStatus?.url,
      versions: pageStatus?.versions || [],
    };
  };

  // Get original reference images used for the current page (custom stories only)
  const getOriginalRefImagesForPage = (): ReferenceImage[] => {
    if (!state?.isCustomStory || !state.referenceImages || !state.pageReferenceImages) {
      return [];
    }
    const pageId = selectedPage === 0 ? "cover" : `page-${selectedPage}`;
    const refIds = state.pageReferenceImages[pageId] || [];

    return refIds
      .map(refId => state.referenceImages?.find(r => r.id.toUpperCase() === refId.toUpperCase()))
      .filter((r): r is ReferenceImage => r !== undefined);
  };

  // Handle new reference image upload
  const handleRefImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      showError("Please select an image file");
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      showError("Image must be less than 5MB");
      return;
    }

    // Convert to base64 and add to attached refs
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      // Generate ID like #01, #02, etc. based on existing refs count
      const existingCount = (state?.referenceImages?.length || 0) + attachedRefImages.length;
      const newId = `#${String(existingCount + 1).padStart(2, "0")}`;
      const newRef: ReferenceImage = {
        id: newId,
        url: base64,
        name: file.name,
        displayName: file.name.replace(/\.[^/.]+$/, "").substring(0, 50),
      };
      setAttachedRefImages(prev => [...prev, newRef]);
      showSuccess(`Reference ${newId} attached`);
    };
    reader.readAsDataURL(file);

    // Reset input
    if (refImageInputRef.current) {
      refImageInputRef.current.value = "";
    }
  };

  // Remove an attached reference image
  const removeAttachedRefImage = (id: string) => {
    setAttachedRefImages(prev => prev.filter(r => r.id !== id));
  };

  // Update ref image description
  const updateRefImageDescription = (id: string, newName: string) => {
    setAttachedRefImages(prev => prev.map(r =>
      r.id === id ? { ...r, displayName: newName.substring(0, 50) } : r
    ));
    setEditingRefId(null);
    setEditingRefName("");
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
  const currentText = editedText[selectedPage] ?? getCurrentPageText();
  const isCover = selectedPage === 0;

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

          <div className="flex items-center gap-3">
            {/* PDF button */}
            <Link
              href={`/book/${bookId}/pdf`}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-brand-purple-muted text-white rounded-lg hover:bg-brand-purple transition-colors text-sm"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              PDF
            </Link>

            {/* Free edits badge */}
            <div className="text-sm hidden sm:block">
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

            <button
              onClick={() => router.push(`/book/${bookId}?refresh=${Date.now()}`)}
              className="px-4 py-2 bg-accent-gold text-brand-dark font-semibold rounded-lg hover:bg-accent-gold-light transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-6 relative z-0">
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
                      {currentPage?.isStuck ? (
                        <>
                          <svg className="w-12 h-12 text-amber-500 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                          </svg>
                          <p className="text-amber-500 font-medium">Generation appears stuck</p>
                          <p className="text-sm text-text-muted mt-1">Click Force Retry below to restart</p>
                        </>
                      ) : (
                        <>
                          <div className="w-16 h-16 border-4 border-accent-gold border-t-transparent rounded-full animate-spin mb-4" />
                          <p className="text-text-muted">Generating new image...</p>
                          <p className="text-sm text-text-muted/60 mt-1">
                            {countdownSeconds !== null && countdownSeconds > 0
                              ? `${countdownSeconds} seconds remaining`
                              : countdownSeconds === 0
                                ? "Almost done..."
                                : "This takes about 45 seconds"
                            }
                          </p>
                        </>
                      )}
                    </div>
                  ) : currentPage?.url && !failedImages.has(selectedPage) ? (
                    <div className="relative w-full h-full">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`${currentPage.url}${currentPage.url.includes("?") ? "&" : "?"}v=${selectedPage}`}
                        alt={`Page ${selectedPage}`}
                        className="w-full h-full object-contain"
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

              {/* Story text below image - styled like book page */}
              {!isCover && (
                <div className="mt-0 -mx-4 px-4">
                  <div className="bg-white rounded-b-xl shadow-lg border-t-0 overflow-hidden">
                    {/* Book page text area */}
                    <div className="p-4 md:p-6">
                      <textarea
                        value={currentText}
                        onChange={(e) => setEditedText(prev => ({ ...prev, [selectedPage]: e.target.value }))}
                        className="w-full min-h-[100px] bg-transparent text-gray-900 placeholder-gray-400 resize-y focus:outline-none text-base md:text-lg leading-relaxed font-serif"
                        placeholder="Enter the story text for this page..."
                        style={{ fontFamily: "'Georgia', 'Times New Roman', serif" }}
                      />
                    </div>
                    {/* Save bar */}
                    <div className="flex items-center justify-between px-4 py-2 bg-gray-50 border-t border-gray-200">
                      <span className="text-xs text-gray-500">
                        {hasUnsavedTextChanges() ? (
                          <span className="text-amber-600 font-medium">● Unsaved changes</span>
                        ) : (
                          "Story text"
                        )}
                      </span>
                      {hasUnsavedTextChanges() && (
                        <button
                          onClick={handleSaveText}
                          disabled={isSavingText}
                          className="text-xs px-3 py-1 bg-green-600 text-white rounded-full hover:bg-green-500 transition-colors disabled:opacity-50"
                        >
                          {isSavingText ? "Saving..." : "Save"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Page indicator with keyboard hint - below text */}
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
            {/* Tab selector */}
            <div className="bg-brand-purple rounded-2xl border border-brand-purple-muted overflow-hidden">
              <div className="flex border-b border-brand-purple-muted">
                <button
                  onClick={() => setActiveTab("image")}
                  className={`flex-1 py-3 text-sm font-semibold transition-colors ${
                    activeTab === "image"
                      ? "bg-brand-purple-muted text-white"
                      : "text-text-muted hover:text-white"
                  }`}
                >
                  🖼️ Image
                </button>
                {!isCover && (
                  <button
                    onClick={() => setActiveTab("text")}
                    className={`flex-1 py-3 text-sm font-semibold transition-colors ${
                      activeTab === "text"
                        ? "bg-brand-purple-muted text-white"
                        : "text-text-muted hover:text-white"
                    }`}
                  >
                    ✏️ Text {hasUnsavedTextChanges() && <span className="text-amber-500">•</span>}
                  </button>
                )}
              </div>

              <div className="p-4">
                {activeTab === "image" ? (
                  <>
                    {/* Force Retry for stuck pages */}
                    {currentPage?.isStuck ? (
                      <>
                        <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 mb-4">
                          <p className="text-sm text-amber-500">
                            This page appears to be stuck. Click Force Retry to restart generation.
                          </p>
                        </div>
                        <button
                          onClick={handleForceRetry}
                          disabled={isRegenerating}
                          className="w-full py-3 rounded-xl font-semibold transition-all bg-amber-500 text-brand-dark hover:bg-amber-400"
                        >
                          {isRegenerating ? (
                            <span className="flex items-center justify-center gap-2">
                              <div className="w-4 h-4 border-2 border-brand-dark border-t-transparent rounded-full animate-spin" />
                              Retrying...
                            </span>
                          ) : (
                            "Force Retry"
                          )}
                        </button>
                      </>
                    ) : (
                      <>
                        {/* Edit Mode Selection */}
                        <div className="space-y-2 mb-4">
                          <h3 className="font-semibold text-white">What would you like to do?</h3>

                          {/* Tweak option */}
                          <label
                            className={`flex items-start gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${
                              editMode === "tweak"
                                ? "border-accent-teal bg-accent-teal/10"
                                : "border-brand-purple-muted hover:border-brand-purple-muted/80"
                            }`}
                          >
                            <input
                              type="radio"
                              name="editMode"
                              value="tweak"
                              checked={editMode === "tweak"}
                              onChange={() => setEditMode("tweak")}
                              className="mt-1 accent-accent-teal"
                            />
                            <div>
                              <div className="font-medium text-white flex items-center gap-2">
                                <svg className="w-4 h-4 text-accent-teal" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                                Tweak this image
                              </div>
                              <p className="text-xs text-text-muted mt-1">
                                Keep the image exactly the same, only change what you describe
                              </p>
                            </div>
                          </label>

                          {/* New image option */}
                          <label
                            className={`flex items-start gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${
                              editMode === "new"
                                ? "border-accent-gold bg-accent-gold/10"
                                : "border-brand-purple-muted hover:border-brand-purple-muted/80"
                            }`}
                          >
                            <input
                              type="radio"
                              name="editMode"
                              value="new"
                              checked={editMode === "new"}
                              onChange={() => setEditMode("new")}
                              className="mt-1 accent-accent-gold"
                            />
                            <div>
                              <div className="font-medium text-white flex items-center gap-2">
                                <svg className="w-4 h-4 text-accent-gold" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                </svg>
                                Create new image
                              </div>
                              <p className="text-xs text-text-muted mt-1">
                                Generate a completely different image based on your description
                              </p>
                            </div>
                          </label>
                        </div>

                        {/* Description field */}
                        <div className="mb-4">
                          <label className="block text-sm font-medium text-white mb-2">
                            {editMode === "tweak" ? (
                              <>Describe the changes <span className="text-red-400">*</span></>
                            ) : (
                              <>Describe the new image <span className="text-text-muted">(optional)</span></>
                            )}
                          </label>
                          <textarea
                            value={editInstructions}
                            onChange={(e) => setEditInstructions(e.target.value)}
                            placeholder={
                              editMode === "tweak"
                                ? "What should change?\n\nExample: Make the sky more purple, add a rainbow in the background"
                                : "Describe what you want (or leave blank to regenerate with original settings)..."
                            }
                            className="w-full h-24 bg-brand-dark border border-brand-purple-muted rounded-lg px-3 py-2 text-white placeholder-text-muted/50 resize-none focus:outline-none focus:border-accent-gold text-sm"
                            disabled={currentPage?.isGenerating || isRegenerating}
                          />
                        </div>

                        {/* Reference Images Section (Custom stories only) */}
                        {state.isCustomStory && (
                          <div className="mb-4 p-3 bg-brand-dark/50 rounded-xl border border-brand-purple-muted/50">
                            <h4 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
                              <svg className="w-4 h-4 text-accent-gold" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                              Reference Images
                            </h4>

                            {/* Crew caricatures (always included) */}
                            {state.charactersSnapshot && state.charactersSnapshot.length > 0 && (
                              <div className="mb-3">
                                <p className="text-xs text-accent-teal mb-2 font-medium">Crew (always included):</p>
                                <div className="flex gap-2 flex-wrap">
                                  {state.charactersSnapshot.map((char) => (
                                    <div key={char.id} className="relative">
                                      <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-accent-teal">
                                        {char.generated_image_url ? (
                                          <Image
                                            src={char.generated_image_url}
                                            alt={char.name}
                                            width={48}
                                            height={48}
                                            className="object-cover w-full h-full"
                                            unoptimized
                                          />
                                        ) : (
                                          <div className="w-full h-full bg-brand-purple flex items-center justify-center text-white text-xs">
                                            {char.name[0]}
                                          </div>
                                        )}
                                      </div>
                                      <p className="text-xs text-text-muted text-center truncate max-w-12 mt-0.5">
                                        {char.name}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* References used on THIS page */}
                            {getOriginalRefImagesForPage().length > 0 && (
                              <div className="mb-3">
                                <p className="text-xs text-text-muted mb-2">Used on this page:</p>
                                <div className="flex gap-2 flex-wrap">
                                  {getOriginalRefImagesForPage().map((ref) => (
                                    <div key={ref.id} className="relative group">
                                      <div className="w-14 h-14 rounded-lg overflow-hidden border border-accent-gold">
                                        <Image
                                          src={ref.url}
                                          alt={ref.displayName || ref.name}
                                          width={56}
                                          height={56}
                                          className="object-cover w-full h-full"
                                          unoptimized
                                        />
                                      </div>
                                      <span className="absolute -top-1 -left-1 bg-accent-gold text-brand-dark text-xs px-1 rounded font-medium">
                                        {ref.id}
                                      </span>
                                      <p className="text-xs text-text-muted truncate max-w-14 mt-0.5">
                                        {ref.displayName || ref.name}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* New refs attached for this edit */}
                            {attachedRefImages.length > 0 && (
                              <div className="mb-3">
                                <p className="text-xs text-green-400 mb-2 font-medium">New for this edit:</p>
                                <div className="flex gap-2 flex-wrap">
                                  {attachedRefImages.map((ref) => (
                                    <div key={ref.id} className="relative group">
                                      <div className="w-14 h-14 rounded-lg overflow-hidden border-2 border-green-400">
                                        <Image
                                          src={ref.url}
                                          alt={ref.displayName || ref.name}
                                          width={56}
                                          height={56}
                                          className="object-cover w-full h-full"
                                          unoptimized
                                        />
                                      </div>
                                      <button
                                        onClick={() => removeAttachedRefImage(ref.id)}
                                        className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-4 h-4 flex items-center justify-center text-xs hover:bg-red-400"
                                      >
                                        ×
                                      </button>
                                      <span className="absolute -top-1 -left-1 bg-green-400 text-brand-dark text-xs px-1 rounded font-medium">
                                        {ref.id}
                                      </span>
                                      {editingRefId === ref.id ? (
                                        <input
                                          type="text"
                                          value={editingRefName}
                                          onChange={(e) => setEditingRefName(e.target.value)}
                                          onBlur={() => updateRefImageDescription(ref.id, editingRefName)}
                                          onKeyDown={(e) => {
                                            if (e.key === "Enter") updateRefImageDescription(ref.id, editingRefName);
                                          }}
                                          className="w-14 text-xs bg-brand-dark border border-green-400 rounded px-1 py-0.5 text-white mt-0.5"
                                          autoFocus
                                          maxLength={50}
                                        />
                                      ) : (
                                        <p
                                          onClick={() => {
                                            setEditingRefId(ref.id);
                                            setEditingRefName(ref.displayName || ref.name);
                                          }}
                                          className="text-xs text-green-400 truncate max-w-14 mt-0.5 cursor-pointer hover:underline"
                                          title="Click to edit"
                                        >
                                          {ref.displayName || ref.name}
                                        </p>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Collapsible: All reference images in book */}
                            {state.referenceImages && state.referenceImages.length > 0 && (
                              <div className="mb-3 border-t border-brand-purple-muted/50 pt-2">
                                <button
                                  onClick={() => setShowAllRefs(!showAllRefs)}
                                  className="flex items-center gap-1 text-xs text-text-muted hover:text-white transition-colors w-full"
                                >
                                  <svg
                                    className={`w-3 h-3 transition-transform ${showAllRefs ? "rotate-90" : ""}`}
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                  </svg>
                                  All book references ({state.referenceImages.length})
                                </button>
                                {showAllRefs && (
                                  <div className="flex gap-2 flex-wrap mt-2">
                                    {state.referenceImages.map((ref) => (
                                      <div key={ref.id} className="relative group">
                                        <div className="w-12 h-12 rounded-lg overflow-hidden border border-brand-purple-muted opacity-70 hover:opacity-100 transition-opacity">
                                          <Image
                                            src={ref.url}
                                            alt={ref.displayName || ref.name}
                                            width={48}
                                            height={48}
                                            className="object-cover w-full h-full"
                                            unoptimized
                                          />
                                        </div>
                                        <span className="absolute -top-1 -left-1 bg-brand-purple text-xs px-1 rounded text-white">
                                          {ref.id}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Upload button */}
                            <input
                              type="file"
                              ref={refImageInputRef}
                              onChange={handleRefImageUpload}
                              accept="image/*"
                              className="hidden"
                            />
                            <button
                              onClick={() => refImageInputRef.current?.click()}
                              disabled={attachedRefImages.length >= 3 || currentPage?.isGenerating || isRegenerating}
                              className={`w-full py-2 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                                attachedRefImages.length >= 3 || currentPage?.isGenerating || isRegenerating
                                  ? "bg-brand-dark/50 text-text-muted cursor-not-allowed"
                                  : "bg-brand-purple-muted text-white hover:bg-brand-purple"
                              }`}
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                              </svg>
                              {attachedRefImages.length >= 3
                                ? "Max 3 references"
                                : "Add reference image"
                              }
                            </button>
                            <p className="text-xs text-text-muted/70 mt-1 text-center">
                              {getOriginalRefImagesForPage().length === 0 && attachedRefImages.length === 0
                                ? "No references used for this page"
                                : "Add images to guide the AI"}
                            </p>
                          </div>
                        )}

                        {/* Single action button */}
                        <button
                          onClick={editMode === "tweak" ? handleEditImage : handleRegenerate}
                          disabled={
                            currentPage?.isGenerating ||
                            isRegenerating ||
                            (editMode === "tweak" && !editInstructions.trim())
                          }
                          className={`w-full py-3 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 ${
                            currentPage?.isGenerating ||
                            isRegenerating ||
                            (editMode === "tweak" && !editInstructions.trim())
                              ? "bg-brand-dark text-text-muted cursor-not-allowed"
                              : editMode === "tweak"
                                ? "bg-accent-teal text-white hover:bg-accent-teal/80"
                                : "bg-accent-gold text-brand-dark hover:bg-accent-gold-light"
                          }`}
                        >
                          {currentPage?.isGenerating || isRegenerating ? (
                            <>
                              <div className={`w-4 h-4 border-2 ${editMode === "tweak" ? "border-white" : "border-brand-dark"} border-t-transparent rounded-full animate-spin`} />
                              Generating...
                            </>
                          ) : (
                            <>
                              {editMode === "tweak" ? "Apply Changes" : "Generate New Image"}
                              <span className="text-xs opacity-75">
                                ({state.freeEditsRemaining > 0 ? "Free" : "1 token"})
                              </span>
                            </>
                          )}
                        </button>

                        {editMode === "tweak" && !editInstructions.trim() && (
                          <p className="text-xs text-amber-400 mt-2 text-center">
                            Please describe what you want to change
                          </p>
                        )}
                      </>
                    )}
                  </>
                ) : (
                  /* Text editing tab */
                  <>
                    <h3 className="font-semibold text-white mb-2">Edit Page Text</h3>
                    <p className="text-xs text-text-muted mb-3">
                      Edit the story text for this page. Changes are saved separately from image edits.
                    </p>

                    <textarea
                      value={currentText}
                      onChange={(e) => setEditedText(prev => ({ ...prev, [selectedPage]: e.target.value }))}
                      className="w-full h-40 bg-brand-dark border border-brand-purple-muted rounded-lg px-3 py-2 text-white placeholder-text-muted/50 resize-none focus:outline-none focus:border-accent-gold text-sm"
                      placeholder="Enter the story text for this page..."
                    />

                    <button
                      onClick={handleSaveText}
                      disabled={isSavingText || !hasUnsavedTextChanges()}
                      className={`w-full mt-3 py-3 rounded-xl font-semibold transition-all ${
                        isSavingText || !hasUnsavedTextChanges()
                          ? "bg-brand-dark text-text-muted cursor-not-allowed"
                          : "bg-green-600 text-white hover:bg-green-500"
                      }`}
                    >
                      {isSavingText ? (
                        <span className="flex items-center justify-center gap-2">
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          Saving...
                        </span>
                      ) : hasUnsavedTextChanges() ? (
                        "Save Text (Free)"
                      ) : (
                        "No Changes"
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Version history - only show in image tab */}
            {activeTab === "image" && currentPage?.versions && currentPage.versions.length > 0 && (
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
                <li>• <strong>Apply Edit</strong> keeps the image similar</li>
                <li>• <strong>Create New</strong> generates a fresh image</li>
                <li>• Text edits are always free</li>
                <li>• Previous versions are saved automatically</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
