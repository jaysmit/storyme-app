"use client";

import { useEffect, useState, Suspense, useRef } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import BookViewer from "@/components/BookViewer";
import { showSuccess } from "@/components/ui/Toast";

interface SharedPage {
  page_number: number;
  url: string | null;
  title: string;
  story_text: string | null;
  locked: boolean;
}

interface SharedBook {
  id: string;
  title?: string;
  cover_url: string | null;
  page_count?: number;
  created_at?: string;
  owner_name?: string;
  story_title?: string;
  status?: "creating" | "completed";
  message?: string;
  pages?: SharedPage[];
  free_preview_count?: number;
}

function ShareBookContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [book, setBook] = useState<SharedBook | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [initialPage, setInitialPage] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);

  // Check for page parameter (user returning from login)
  const pageParam = searchParams.get("page");
  const verified = searchParams.get("verified");
  const castCode = searchParams.get("cast"); // Cast share code
  const welcomeShownRef = useRef(false);
  const [castInfo, setCastInfo] = useState<{
    characterName: string;
    discountCode: string | null;
  } | null>(null);
  const castTrackRef = useRef(false);

  // Show welcome message when user returns from login
  useEffect(() => {
    if (verified === "true" && !welcomeShownRef.current) {
      welcomeShownRef.current = true;
      showSuccess("Welcome back!", "You can now view the full book.");
    }
  }, [verified]);

  // Track cast share view and get character info
  useEffect(() => {
    async function trackCastView() {
      if (!castCode || !params.id || castTrackRef.current) return;
      castTrackRef.current = true;

      try {
        const res = await fetch(`/api/books/${params.id}/cast-links`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ shareCode: castCode }),
        });

        if (res.ok) {
          const data = await res.json();
          setCastInfo({
            characterName: data.characterName,
            discountCode: data.discountCode,
          });
        }
      } catch (error) {
        console.error("Failed to track cast view:", error);
      }
    }

    trackCastView();
  }, [castCode, params.id]);

  // Sync currentPage with initialPage when it changes
  useEffect(() => {
    setCurrentPage(initialPage);
  }, [initialPage]);

  useEffect(() => {
    async function fetchBook() {
      try {
        const res = await fetch(`/api/share/${params.id}`);
        if (res.status === 404) {
          setError("Book not found");
        } else if (res.ok) {
          const data = await res.json();
          setBook(data);

          // If page param exists, auto-open preview and set initial page
          if (pageParam) {
            const pageNum = parseInt(pageParam);
            if (!isNaN(pageNum)) {
              setShowPreview(true);
              setInitialPage(pageNum);
            }
          }
        } else {
          setError("Failed to load book");
        }
      } catch {
        setError("Failed to load book");
      } finally {
        setLoading(false);
      }
    }
    if (params.id) {
      fetchBook();
    }
  }, [params.id, pageParam]);

  // Handle locked page click - redirect to login with return URL
  const handleLockedPageClick = (pageNumber: number) => {
    const returnUrl = `/share/${params.id}?page=${pageNumber}`;
    router.push(`/login?redirect=${encodeURIComponent(returnUrl)}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-dark flex flex-col">
        <Header theme="dark" />
        <main className="flex-1 flex items-center justify-center">
          <div className="w-12 h-12 border-4 border-accent-gold border-t-transparent rounded-full animate-spin" />
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="min-h-screen bg-brand-dark flex flex-col">
        <Header theme="dark" />
        <main className="flex-1 flex items-center justify-center px-6">
          <div className="text-center">
            <div className="text-6xl mb-4">📚</div>
            <h1 className="text-2xl font-black text-white mb-2">Book Not Found</h1>
            <p className="text-text-muted mb-6">
              This book may have been removed or is no longer available.
            </p>
            <Link
              href="/stories"
              className="inline-block bg-accent-gold text-brand-dark font-bold px-6 py-3 rounded-full hover:bg-accent-gold-light transition-colors"
            >
              Create Your Own Book
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // Book is still being created
  if (book.status === "creating") {
    return (
      <div className="min-h-screen bg-brand-dark flex flex-col">
        <Header theme="dark" />
        <main className="flex-1 flex items-center justify-center px-6">
          <div className="text-center max-w-md">
            {book.cover_url ? (
              <div className="w-48 h-48 mx-auto mb-6 rounded-2xl overflow-hidden shadow-2xl relative">
                <Image
                  src={book.cover_url}
                  alt="Book preview"
                  fill
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                  <div className="w-12 h-12 border-4 border-white border-t-transparent rounded-full animate-spin" />
                </div>
              </div>
            ) : (
              <div className="w-24 h-24 mx-auto mb-6 border-4 border-accent-gold border-t-transparent rounded-full animate-spin" />
            )}
            <h1 className="text-2xl font-black text-white mb-2">
              {book.title || "Book In Progress"}
            </h1>
            <p className="text-text-muted mb-6">
              This magical storybook is still being created. Check back soon to see the finished masterpiece!
            </p>
            <Link
              href="/stories"
              className="inline-block bg-accent-gold text-brand-dark font-bold px-6 py-3 rounded-full hover:bg-accent-gold-light transition-colors"
            >
              Create Your Own Book
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // Prepare all pages for viewer
  const allPages = (book.pages || [])
    .filter(p => p.url)
    .map(p => ({
      page_number: p.page_number,
      url: p.url!,
      title: p.title,
      story_text: p.story_text || undefined,
      locked: p.locked,
    }));

  const currentPageData = allPages[currentPage];
  const isCurrentPageLocked = currentPageData?.locked || false;
  const freePreviewCount = book.free_preview_count || 5;

  return (
    <div className="min-h-screen bg-brand-dark flex flex-col">
      <Header theme="dark" />

      <main className="flex-1 py-8 px-4 md:py-12 md:px-6">
        <div className="max-w-5xl mx-auto">
          {/* Cast Share Banner */}
          {castInfo && (
            <div className="mb-6 bg-gradient-to-r from-pink-500/20 to-purple-500/20 border border-pink-500/30 rounded-2xl p-4 text-center">
              <div className="flex items-center justify-center gap-2 mb-2">
                <span className="text-2xl">🌟</span>
                <span className="text-white font-bold text-lg">
                  Hey {castInfo.characterName}! You&apos;re famous!
                </span>
                <span className="text-2xl">🌟</span>
              </div>
              <p className="text-text-muted text-sm">
                You&apos;re a character in this storybook! Preview the book below.
              </p>
              {castInfo.discountCode && (
                <div className="mt-3 inline-flex items-center gap-2 px-4 py-2 bg-accent-gold/20 rounded-full">
                  <span className="text-accent-gold font-bold">30% OFF</span>
                  <span className="text-text-muted text-sm">your first book</span>
                </div>
              )}
            </div>
          )}
          {/* Book Preview */}
          {showPreview && allPages.length > 0 ? (
            <div className="mb-8">
              {/* Custom viewer wrapper */}
              <div className="relative">
                <BookViewer
                  pages={allPages}
                  title={book.title || "A Magical Storybook"}
                  bookId={book.id}
                  onClose={() => setShowPreview(false)}
                  totalPages={book.page_count}
                  purchased={true} // Don't watermark - book is paid for
                  initialPage={Math.min(initialPage, allPages.length - 1)}
                  onPageChange={(pageIndex) => setCurrentPage(pageIndex)}
                />

                {/* Locked page overlay - shown when viewing page 5+ */}
                {isCurrentPageLocked && (
                  <div className="absolute inset-0 z-20 flex items-center justify-center bg-brand-dark/90 backdrop-blur-sm rounded-3xl">
                    <div className="text-center px-6 py-8 max-w-md">
                      <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-accent-gold/20 flex items-center justify-center">
                        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#F4C95D" strokeWidth="2">
                          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                        </svg>
                      </div>
                      <h3 className="text-2xl font-bold text-white mb-3">
                        Sign in to continue reading
                      </h3>
                      <p className="text-text-muted mb-6">
                        Create a free account to view all {book.page_count} pages and make your own personalized storybooks!
                      </p>
                      <div className="flex flex-col gap-3">
                        <Link
                          href={`/register?redirect=${encodeURIComponent(`/share/${book.id}?page=${currentPage}`)}`}
                          className="bg-accent-gold text-brand-dark font-bold px-6 py-3 rounded-full hover:bg-accent-gold-light transition-colors"
                        >
                          Sign Up Free
                        </Link>
                        <Link
                          href={`/login?redirect=${encodeURIComponent(`/share/${book.id}?page=${currentPage}`)}`}
                          className="border border-white/30 text-white font-medium px-6 py-3 rounded-full hover:bg-white/10 transition-colors"
                        >
                          Already have an account? Log in
                        </Link>
                      </div>
                      <p className="text-text-muted text-sm mt-6">
                        You&apos;ve previewed {freePreviewCount} of {book.page_count} pages
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* CTA below viewer for non-locked pages */}
              {!isCurrentPageLocked && (
                <div className="mt-6 bg-gradient-to-r from-accent-gold/20 to-accent-gold/10 border border-accent-gold/30 rounded-2xl p-6 text-center">
                  <h3 className="text-xl font-bold text-white mb-2">
                    Love this story?
                  </h3>
                  <p className="text-text-muted mb-4">
                    Create your own personalized storybook with your family as the characters!
                  </p>
                  <Link
                    href={castInfo?.discountCode
                      ? `/register?discount=${encodeURIComponent(castInfo.discountCode)}`
                      : "/register"}
                    className="inline-block bg-accent-gold text-brand-dark font-bold px-6 py-3 rounded-full hover:bg-accent-gold-light transition-colors"
                  >
                    {castInfo?.discountCode ? "Create Your Own Book (30% Off!)" : "Create Your Own Book"}
                  </Link>
                </div>
              )}
            </div>
          ) : (
            /* Initial view with cover and info */
            <div className="bg-brand-purple-light border border-brand-purple-muted rounded-3xl p-6 md:p-8 mb-8">
              <div className="flex flex-col md:flex-row gap-8 items-center">
                {/* Cover Image */}
                <div className="w-full md:w-1/2 aspect-[3/4] relative rounded-2xl overflow-hidden shadow-2xl">
                  {book.cover_url ? (
                    <Image
                      src={book.cover_url}
                      alt={book.title || "Storybook"}
                      fill
                      className="object-cover"
                      sizes="(max-width: 768px) 100vw, 50vw"
                    />
                  ) : (
                    <div className="w-full h-full bg-brand-purple flex items-center justify-center">
                      <span className="text-6xl">📖</span>
                    </div>
                  )}
                  {/* Made with Fable & Me badge */}
                  <div className="absolute bottom-3 left-3 right-3 bg-brand-dark/80 backdrop-blur-sm rounded-xl px-3 py-2 flex items-center gap-2">
                    <svg
                      className="w-5 h-5"
                      viewBox="0 0 40 40"
                      fill="none"
                      stroke="#F4C95D"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M5 11c5-2 10-2 15 2v20c-5-4-10-4-15-2z" />
                      <path d="M35 11c-5-2-10-2-15 2v20c5-4 10-4 15-2z" />
                      <path d="M28 2l1.2 3 3 1.2-3 1.2L28 10.4l-1.2-3-3-1.2 3-1.2z" fill="#E0AE2C" stroke="#E0AE2C" />
                    </svg>
                    <span className="text-xs font-bold text-white">Made with Fable & Me</span>
                  </div>
                </div>

                {/* Book Info */}
                <div className="w-full md:w-1/2 text-center md:text-left">
                  <h1 className="text-3xl md:text-4xl font-black text-white mb-3">
                    {book.title || "A Magical Storybook"}
                  </h1>
                  {book.story_title && (
                    <p className="text-accent-gold font-bold mb-4">
                      Based on &quot;{book.story_title}&quot;
                    </p>
                  )}
                  <p className="text-text-muted mb-2">
                    Created by <span className="text-white font-bold">{book.owner_name}</span>
                  </p>
                  <p className="text-text-muted text-sm mb-6">
                    {book.page_count} pages
                  </p>

                  {/* Preview Button */}
                  <div className="space-y-4">
                    {(book.pages?.length || 0) > 0 ? (
                      <button
                        onClick={() => setShowPreview(true)}
                        className="block w-full md:w-auto md:inline-block bg-accent-gold text-brand-dark font-extrabold px-8 py-4 rounded-full hover:bg-accent-gold-light transition-colors text-center"
                      >
                        Preview Book
                      </button>
                    ) : (
                      <Link
                        href="/register"
                        className="block w-full md:w-auto md:inline-block bg-accent-gold text-brand-dark font-extrabold px-8 py-4 rounded-full hover:bg-accent-gold-light transition-colors text-center"
                      >
                        Create Your Own Book
                      </Link>
                    )}
                    <p className="text-text-muted text-sm">
                      Turn your family into storybook characters!
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Features Section */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6 text-center">
              <div className="text-4xl mb-3">📸</div>
              <h3 className="text-white font-bold mb-2">Upload Photos</h3>
              <p className="text-text-muted text-sm">
                Turn your family photos into illustrated characters
              </p>
            </div>
            <div className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6 text-center">
              <div className="text-4xl mb-3">📖</div>
              <h3 className="text-white font-bold mb-2">Choose a Story</h3>
              <p className="text-text-muted text-sm">
                Pick from our magical story templates or write your own
              </p>
            </div>
            <div className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6 text-center">
              <div className="text-4xl mb-3">🎁</div>
              <h3 className="text-white font-bold mb-2">Order a Print</h3>
              <p className="text-text-muted text-sm">
                Get a beautiful hardcover book delivered to your door
              </p>
            </div>
          </div>

          {/* Social Proof */}
          <div className="text-center">
            <p className="text-text-muted">
              Join thousands of families creating magical memories
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default function ShareBookPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-brand-dark flex flex-col">
          <Header theme="dark" />
          <main className="flex-1 flex items-center justify-center">
            <div className="w-12 h-12 border-4 border-accent-gold border-t-transparent rounded-full animate-spin" />
          </main>
          <Footer />
        </div>
      }
    >
      <ShareBookContent />
    </Suspense>
  );
}
