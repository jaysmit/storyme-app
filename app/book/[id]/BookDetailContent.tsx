"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import BookViewer from "@/components/BookViewer";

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

interface Book {
  id: string;
  status: string;
  preview_pages: BookPage[];
  personalized_pages?: PersonalizedPage[];
  text_overlays?: TextOverlay[];
  metadata?: {
    storySlug?: string;
    bookId?: string;
    artStyle?: string;
  };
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
  const [book, setBook] = useState<Book | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagesWithText, setPagesWithText] = useState<BookPage[]>([]);

  useEffect(() => {
    fetchBook();
  }, [bookId]);

  async function fetchBook() {
    setLoading(true);
    try {
      const res = await fetch(`/api/books/${bookId}`);
      if (res.ok) {
        const data = await res.json();
        const bookData = data.book as Book;
        setBook(bookData);

        // Build pages with story text
        const pages = (bookData.preview_pages || []).map((p) => ({
          ...p,
          story_text: undefined as string | undefined,
        }));

        // Merge personalized text if available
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
        } else if (bookData.metadata?.bookId) {
          // Try to fetch story text from API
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
  }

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

  const storyTitle = storyTitles[book.metadata?.storySlug || ""] || "Your Story";

  return (
    <div className="min-h-screen bg-brand-dark flex flex-col">
      <Header theme="dark" />

      <main className="flex-1 py-12 px-6">
        <div className="max-w-5xl mx-auto">
          {/* Header */}
          <div className="flex justify-between items-start mb-8">
            <div>
              <Link
                href="/create"
                className="inline-flex items-center gap-2 text-text-muted hover:text-white mb-4 transition-colors"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M19 12H5M12 19l-7-7 7-7" />
                </svg>
                Back to create
              </Link>
              <h1 className="text-4xl font-black text-white">{storyTitle}</h1>
              <p className="text-lg text-text-muted mt-2">
                {pagesWithText.length} preview pages • {book.metadata?.artStyle || "glow"} style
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
              />

              {/* Actions */}
              <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
                <Link
                  href={`/book/${bookId}/edit`}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-brand-purple border border-brand-purple-muted text-white font-bold rounded-full hover:bg-brand-purple-light transition-colors"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                  </svg>
                  Edit Text Overlays
                </Link>
                <button className="bg-accent-gold text-brand-dark font-extrabold px-8 py-4 rounded-full hover:bg-accent-gold-light transition-colors">
                  Order Printed Book — $49.95
                </button>
              </div>
              <p className="text-xs text-text-muted mt-4 text-center">
                Edit text position and styling before ordering • Includes hardcover book + digital PDF
              </p>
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
    </div>
  );
}
