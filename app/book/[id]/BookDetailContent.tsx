"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import BookViewer from "@/components/BookViewer";
import BookFeedback from "@/components/BookFeedback";
import NotifyCastModal from "@/components/NotifyCastModal";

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

interface PersonalizedPage {
  page_number: number;
  title: string;
  story_text: string;
}

interface BookPage {
  page_number: number;
  url: string;
  title: string;
  story_text?: string;
}

interface LockedPage {
  page_number: number;
  url: string;
  title: string;
  locked: boolean;
}

interface Book {
  id: string;
  status: string;
  preview_pages: BookPage[];
  locked_pages?: LockedPage[];
  personalized_pages?: PersonalizedPage[];
  text_overlays?: TextOverlay[];
  metadata?: {
    storySlug?: string;
    bookId?: string;
    artStyle?: string;
    bookTitle?: string;
  };
  characters_snapshot?: Array<{ id: string; name: string; generated_image_url?: string }>;
  created_at: string;
  purchased?: boolean;
}

interface Props {
  bookId: string;
}

const storyTitles: Record<string, string> = {
  "dragon-castle-valley": "The Dragon of Castle Valley",
  "fairy-glade": "The Fairy Glade",
  "grand-final-day": "Grand Final Day",
  "cloud-ship": "Captain of the Cloud Ship",
  "super-squad": "The Super Squad and the Sorceress",
  "galaxy-road-trip": "The Great Galaxy Road Trip",
};

export default function BookDetailContent({ bookId }: Props) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [book, setBook] = useState<Book | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagesWithText, setPagesWithText] = useState<BookPage[]>([]);
  const [lockedPages, setLockedPages] = useState<LockedPage[]>([]);
  const [isOwner, setIsOwner] = useState(false);
  const [isPreview, setIsPreview] = useState(false);
  const [totalPages, setTotalPages] = useState(0);
  const [initialPage, setInitialPage] = useState(0);
  const [showCastModal, setShowCastModal] = useState(false);
  const [bookTitle, setBookTitle] = useState("Your Story");
  const castModalShownRef = useRef(false);

  // Check for page parameter in URL (from sign-in redirect)
  useEffect(() => {
    const pageParam = searchParams.get("page");
    if (pageParam) {
      const pageNum = parseInt(pageParam, 10);
      if (!isNaN(pageNum)) {
        setInitialPage(pageNum);
        // Clear the page param from URL to avoid re-applying on refresh
        router.replace(`/book/${bookId}`, { scroll: false });
      }
    }
  }, [searchParams, router, bookId]);

  const fetchBook = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/books/${bookId}`);
      if (res.ok) {
        const data = await res.json();
        const bookData = data.book as Book;
        setBook(bookData);
        setIsOwner(data.isOwner ?? false);
        setIsPreview(data.isPreview ?? false);
        setTotalPages(data.totalPages ?? bookData.preview_pages?.length ?? 0);
        setLockedPages(bookData.locked_pages ?? []);

        // Set book title from metadata
        const metadataTitle = bookData.metadata?.bookTitle || storyTitles[bookData.metadata?.storySlug || ""] || "Your Story";
        setBookTitle(metadataTitle);

        // Show cast modal for newly completed books (owner only)
        if (
          data.isOwner &&
          bookData.status === "completed" &&
          bookData.characters_snapshot &&
          bookData.characters_snapshot.length > 0 &&
          !castModalShownRef.current
        ) {
          // Check if we've already shown this modal for this book (stored in localStorage)
          const shownBooks = JSON.parse(localStorage.getItem("castModalShownBooks") || "[]");
          if (!shownBooks.includes(bookId)) {
            // Delay showing modal slightly for better UX
            setTimeout(() => {
              setShowCastModal(true);
              castModalShownRef.current = true;
              // Remember we showed it
              localStorage.setItem(
                "castModalShownBooks",
                JSON.stringify([...shownBooks, bookId])
              );
            }, 1500);
          }
        }

        // Build pages with story text
        // Story text may come directly in preview_pages (for non-owners) or from personalized_pages
        const pages = (bookData.preview_pages || []).map((p: BookPage) => ({
          ...p,
          story_text: p.story_text, // Keep existing story_text if present
        }));

        // Merge personalized text if available (may override or supplement)
        if (bookData.personalized_pages && bookData.personalized_pages.length > 0) {
          for (const page of pages) {
            const personalized = bookData.personalized_pages.find(
              (pp) => pp.page_number === page.page_number
            );
            if (personalized) {
              page.title = personalized.title;
              page.story_text = personalized.story_text;
            }
          }
        } else if (bookData.metadata?.bookId && data.isOwner) {
          // Only fetch story text for owner (non-owners get limited data)
          try {
            const storyRes = await fetch(`/api/books/${bookId}/story-text`);
            if (storyRes.ok) {
              const storyData = await storyRes.json();
              if (storyData.format === "v2" && storyData.pages) {
                for (const page of pages) {
                  const storyPage = storyData.pages.find(
                    (sp: PersonalizedPage) => sp.page_number === page.page_number
                  );
                  if (storyPage) {
                    page.title = storyPage.title;
                    page.story_text = storyPage.story_text;
                  }
                }
              }
            }
          } catch (err) {
            console.error("Failed to fetch story text:", err);
          }
        }

        setPagesWithText(pages);
      } else {
        setError("Book not found");
      }
    } catch (err) {
      console.error("Failed to fetch book:", err);
      setError("Failed to load book");
    }
    setLoading(false);
  }, [bookId]);

  // Initial fetch and refresh when coming from editor
  useEffect(() => {
    fetchBook();
  }, [fetchBook]);

  // Also refresh if URL has refresh param (from editor)
  useEffect(() => {
    const refresh = searchParams.get("refresh");
    if (refresh) {
      fetchBook();
      // Clear the refresh param from URL
      router.replace(`/book/${bookId}`, { scroll: false });
    }
  }, [searchParams, fetchBook, router, bookId]);

  // Handle locked page click - redirect to sign in with return URL
  // Must be defined before early returns to maintain hooks order
  const handleLockedPageClick = useCallback((pageNumber: number) => {
    const returnUrl = `/book/${bookId}?page=${pageNumber}`;
    router.push(`/login?redirect=${encodeURIComponent(returnUrl)}`);
  }, [bookId, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-dark flex flex-col">
        <Header theme="dark" />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-accent-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-text-muted">Loading your book...</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="min-h-screen bg-brand-dark flex flex-col">
        <Header theme="dark" />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="text-6xl mb-4">📚</div>
            <h1 className="text-4xl font-black text-white mb-4">
              {error || "Book not found"}
            </h1>
            <p className="text-text-muted mb-8">
              This book might have been deleted or doesn&apos;t exist.
            </p>
            <Link
              href="/create"
              className="inline-block bg-accent-gold text-brand-dark font-extrabold px-8 py-4 rounded-full"
            >
              Create a new book
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const storyTitle = book.metadata?.bookTitle || storyTitles[book.metadata?.storySlug || ""] || "Your Story";
  const hasCharacters = (book.characters_snapshot?.length || 0) > 0;

  // Visitor view (preview mode)
  if (isPreview && !isOwner) {
    const hiddenPages = totalPages - pagesWithText.length;

    return (
      <div className="min-h-screen bg-brand-dark flex flex-col">
        <Header theme="dark" />

        <main className="flex-1 py-12 px-6">
          <div className="max-w-5xl mx-auto">
            {/* Header */}
            <div className="text-center mb-8">
              <span className="inline-block px-3 py-1 bg-accent-gold/20 text-accent-gold rounded-full text-sm font-bold mb-4">
                Shared with you
              </span>
              <h1 className="text-4xl font-black text-white mb-2">{storyTitle}</h1>
              <p className="text-lg text-text-muted">
                A personalized storybook created with Fable & Me
              </p>
            </div>

            {/* Book viewer */}
            {pagesWithText.length > 0 && (
              <BookViewer
                pages={pagesWithText}
                title={storyTitle}
                textOverlays={book.text_overlays}
                bookId={book.id}
                purchased={false}
                showActions={false}
                bookCategory="book"
                lockedPages={lockedPages}
                totalPages={totalPages}
                onLockedPageClick={handleLockedPageClick}
                initialPage={Math.max(0, Math.min(initialPage, pagesWithText.length - 1))}
              />
            )}

            {/* Sign up to see more section */}
            {hiddenPages > 0 && (
              <div className="mt-8 bg-gradient-to-br from-brand-purple-light to-brand-purple border border-accent-gold/30 rounded-3xl p-8 text-center relative overflow-hidden">
                {/* Blurred preview cards */}
                <div className="absolute inset-0 flex items-center justify-center gap-4 opacity-20">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="w-32 h-40 bg-brand-purple-muted rounded-lg blur-sm" />
                  ))}
                </div>

                <div className="relative z-10">
                  <div className="inline-flex items-center gap-2 px-4 py-2 bg-accent-gold/20 rounded-full mb-4">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-accent-gold">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0110 0v4" />
                    </svg>
                    <span className="text-accent-gold font-bold">{hiddenPages} more pages</span>
                  </div>

                  <h2 className="text-2xl font-black text-white mb-2">
                    Sign up to see the full story
                  </h2>
                  <p className="text-text-muted mb-6 max-w-md mx-auto">
                    Create a free account to view all {totalPages} pages of this magical adventure.
                  </p>

                  <div className="flex flex-col sm:flex-row gap-4 justify-center">
                    <Link
                      href={`/register?redirect=${encodeURIComponent(`/book/${bookId}`)}`}
                      className="inline-flex items-center justify-center gap-2 bg-accent-gold text-brand-dark font-extrabold px-8 py-4 rounded-full hover:bg-accent-gold-light transition-colors"
                    >
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
                        <circle cx="8.5" cy="7" r="4" />
                        <path d="M20 8v6M23 11h-6" />
                      </svg>
                      Sign Up Free
                    </Link>
                    <Link
                      href={`/login?redirect=${encodeURIComponent(`/book/${bookId}`)}`}
                      className="inline-flex items-center justify-center gap-2 border-2 border-white/30 text-white font-bold px-8 py-4 rounded-full hover:bg-white/10 transition-colors"
                    >
                      Already have an account? Log in
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {/* CTA Section - Create your own */}
            <div className="mt-8 bg-brand-purple-light border border-brand-purple-muted rounded-3xl p-8 text-center">
              <div className="text-6xl mb-4">✨</div>
              <h2 className="text-2xl font-black text-white mb-2">
                Want to make one for your family?
              </h2>
              <p className="text-text-muted mb-6 max-w-md mx-auto">
                Create your own personalized storybook featuring your loved ones as the heroes. Perfect gift for kids and grandparents alike!
              </p>
              <Link
                href="/create"
                className="inline-flex items-center gap-2 bg-accent-teal text-white font-extrabold px-8 py-4 rounded-full hover:bg-accent-teal/80 transition-colors"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                Create Your Own Story
              </Link>
            </div>
          </div>
        </main>

        <Footer />
      </div>
    );
  }

  // Owner view (full access)
  return (
    <div className="min-h-screen bg-brand-dark flex flex-col">
      <Header theme="dark" />

      <main className="flex-1 py-12 px-6">
        <div className="max-w-5xl mx-auto">
          {/* Header */}
          <div className="flex justify-between items-start mb-8">
            <div>
              <Link
                href="/books"
                className="inline-flex items-center gap-2 text-text-muted hover:text-white mb-4 transition-colors"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M19 12H5M12 19l-7-7 7-7" />
                </svg>
                Back to My Books
              </Link>
              <h1 className="text-4xl font-black text-white">{storyTitle}</h1>
              <p className="text-lg text-text-muted mt-2">
                {pagesWithText.length} pages • {book.metadata?.artStyle || "glow"} style
              </p>
            </div>

            {book.status === "preview_ready" && (
              <span className="px-4 py-2 bg-accent-teal/20 text-accent-teal rounded-full text-sm font-bold">
                Preview Ready
              </span>
            )}
          </div>

          {/* Book viewer or status */}
          {book.status === "generating" ? (
            <BookViewer
              pages={[]}
              title={storyTitle}
              isGenerating={true}
              generatingProgress={50}
            />
          ) : pagesWithText.length > 0 ? (
            <>
              <BookViewer
                pages={pagesWithText}
                title={storyTitle}
                textOverlays={book.text_overlays}
                bookId={book.id}
                purchased={book.purchased ?? false}
                showActions={true}
                bookCategory="book"
                initialPage={Math.max(0, Math.min(initialPage, pagesWithText.length - 1))}
              />

              {/* Actions */}
              <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
                <Link
                  href={`/book/${bookId}/editor`}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-accent-teal text-white font-bold rounded-full hover:bg-accent-teal/80 transition-colors"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                  </svg>
                  Edit Book
                </Link>
                <Link
                  href={`/book/${bookId}/print`}
                  className="inline-flex items-center justify-center gap-2 bg-accent-gold text-brand-dark font-extrabold px-8 py-4 rounded-full hover:bg-accent-gold-light transition-colors"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M6 9V2h12v7M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2" />
                    <path d="M6 14h12v8H6z" />
                  </svg>
                  Order Print
                </Link>
              </div>
              <p className="text-xs text-text-muted mt-4 text-center">
                Edit images and text • Order printed hardcover book
              </p>

              {/* Share with Cast button for completed books */}
              {book.status === "completed" && hasCharacters && (
                <div className="mt-6 text-center">
                  <button
                    onClick={() => setShowCastModal(true)}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-pink-500 to-purple-500 text-white font-bold rounded-full hover:from-pink-600 hover:to-purple-600 transition-all shadow-lg"
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="18" cy="5" r="3" />
                      <circle cx="6" cy="12" r="3" />
                      <circle cx="18" cy="19" r="3" />
                      <path d="M8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98" />
                    </svg>
                    Share with the Cast
                  </button>
                  <p className="text-xs text-text-muted mt-2">
                    Let everyone in your story know they&apos;re famous!
                  </p>
                </div>
              )}

              {/* Feedback prompt for completed books */}
              {book.status === "completed" && (
                <div className="mt-8 max-w-sm mx-auto">
                  <BookFeedback bookId={bookId} />
                </div>
              )}
            </>
          ) : (
            <div className="bg-brand-purple-light border border-brand-purple-muted rounded-3xl p-8 text-center">
              <div className="text-6xl mb-4">📚</div>
              <h2 className="text-2xl font-black text-white mb-2">
                No preview yet
              </h2>
              <p className="text-text-muted mb-6">
                Generate a preview to see your storybook pages.
              </p>
              <Link
                href="/create"
                className="inline-block bg-accent-gold text-brand-dark font-extrabold px-8 py-4 rounded-full"
              >
                Generate preview
              </Link>
            </div>
          )}
        </div>
      </main>

      <Footer />

      {/* Cast Share Modal */}
      <NotifyCastModal
        isOpen={showCastModal}
        onClose={() => setShowCastModal(false)}
        bookId={bookId}
        bookTitle={bookTitle}
      />
    </div>
  );
}
